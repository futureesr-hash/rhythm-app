/* ريزم للفنادق — مزامنة بين الأجهزة
   Cloudflare Worker + D1. كل نداء JSON. المصادقة: توكن جهاز (Bearer).
   الغرفة = كود الفندق (8 حروف) + رقم سري يختاره الفندق. السيرفر يحفظ بصمة الرقم فقط.

   /api/sync بيرجّع نتيجة لكل تغيير على حدة (results[]) عشان العميل يعرف بالظبط
   إيه اللي اتطبق وإيه اللي اترفض وليه، بدل ما يعلّم كل حاجة «مرفوعة» ويضيّع الباقي. */

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PBKDF2_ITER = 100000; /* حد Cloudflare */
const MAX_CHANGES = 400;
const MAX_PAYLOAD = 120000;
const MAX_ITEMS = 8000;
const PULL_LIMIT = 2000;
const JOIN_FAIL_WINDOW = 3600e3;
const JOIN_FAIL_MAX = 25;

const CORS = {
  'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS,DELETE',
  'access-control-allow-headers': 'content-type,authorization',
  'access-control-max-age': '86400',
};
function corsHeaders(req, env) {
  const origin = req.headers.get('Origin');
  const allowed = String(env.CORS_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
  if (origin && allowed.includes(origin)) return { ...CORS, 'access-control-allow-origin': origin, 'vary': 'Origin' };
  return { 'vary': 'Origin' };
}
const jsonResponse = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const SAAS_PASSWORD_ITER = 100000;
const SAAS_SESSION_DAYS = 14;
const sha256Hex = async (value) => hex(await crypto.subtle.digest('SHA-256', enc.encode(String(value))));
async function passwordHash(password, saltHex) {
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: SAAS_PASSWORD_ITER }, key, 256);
  return hex(bits);
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return email.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
function cleanText(value, max = 100) {
  return String(value || '').trim().replace(/[<>]/g, '').slice(0, max);
}

async function hotelAccess(db, userId, hotelId) {
  if (!hotelId) return null;
  return db.prepare(
    'SELECT m.role,h.organization_id FROM saas_memberships m ' +
    'JOIN saas_hotels h ON h.id=m.hotel_id JOIN saas_organizations o ON o.id=h.organization_id ' +
    'WHERE m.user_id=? AND m.hotel_id=? AND m.status=? AND h.status=? AND o.status=?'
  ).bind(userId,hotelId,'active','active','active').first();
}


async function organizationWriteEntitlement(db, organizationId, userId, hotelId) {
  const now = Date.now();
  const sub = await db.prepare(
    'SELECT s.id AS subscription_id,p.hotel_limit,p.user_limit FROM saas_subscriptions s ' +
    'JOIN saas_subscription_plans p ON p.id=s.plan_id WHERE s.organization_id=? ' +
    'ORDER BY s.created_at DESC LIMIT 1'
  ).bind(organizationId).first();
  if (!sub) return { allowed: false, reason: 'subscription_missing' };

  const graceRows = await db.prepare(
    'SELECT dimension,ends_at FROM saas_limit_graces WHERE organization_id=?'
  ).bind(organizationId).all();
  const graces = new Map((graceRows.results || []).map(row => [row.dimension, Number(row.ends_at)]));

  if (hotelId) {
    const hotels = await db.prepare(
      'SELECT id FROM saas_hotels WHERE organization_id=? AND status=? ORDER BY created_at,id'
    ).bind(organizationId,'active').all();
    const index = (hotels.results || []).findIndex(row => row.id === hotelId);
    if (index >= Number(sub.hotel_limit) && (graces.get('hotels') === undefined || now > graces.get('hotels'))) {
      return { allowed: false, reason: 'hotel_limit_grace_expired', dimension: 'hotels' };
    }
  }

  const users = await db.prepare(
    'SELECT m.user_id,MIN(m.created_at) AS first_seen FROM saas_memberships m ' +
    'JOIN saas_hotels h ON h.id=m.hotel_id WHERE h.organization_id=? AND m.status=? ' +
    'GROUP BY m.user_id ORDER BY first_seen,m.user_id'
  ).bind(organizationId,'active').all();
  const userRows = users.results || [];
  const userIndex = userRows.findIndex(row => row.user_id === userId);
  const userIsOverLimit = userIndex >= 0
    ? userIndex >= Number(sub.user_limit)
    : userRows.length >= Number(sub.user_limit);
  if (userIsOverLimit && (graces.get('users') === undefined || now > graces.get('users'))) {
    return { allowed: false, reason: 'user_limit_grace_expired', dimension: 'users' };
  }
  return { allowed: true };
}

async function subscriptionIsActive(db, organizationId) {
  const sub = await db.prepare(
    'SELECT status,current_period_end FROM saas_subscriptions WHERE organization_id=? ORDER BY created_at DESC LIMIT 1'
  ).bind(organizationId).first();
  return !!sub && ['trialing','active'].includes(sub.status) && Number(sub.current_period_end) > Date.now();
}

async function saasAuth(req, db) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token || token.length > 200) return { err: { error: 'unauthorized', status: 401 } };
  const hash = await sha256Hex(token);
  const row = await db.prepare(
    'SELECT s.id AS session_id,s.user_id,u.email,u.display_name,u.status AS user_status ' +
    'FROM saas_sessions s JOIN saas_users u ON u.id=s.user_id ' +
    'WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>?'
  ).bind(hash, Date.now()).first();
  if (!row || row.user_status !== 'active') return { err: { error: 'unauthorized', status: 401 } };
  await db.prepare('UPDATE saas_sessions SET last_seen_at=? WHERE id=?').bind(Date.now(), row.session_id).run();
  return { user: row };
}


async function pinHash(pin, saltHex) {
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256);
  return hex(bits);
}

function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return [...b].map((x) => ALPHABET[x % ALPHABET.length]).join('');
}

function cleanPin(pin) {
  const p = String(pin ?? '').replace(/\D/g, '');
  return p.length >= 4 && p.length <= 8 ? p : null;
}

async function nextSeq(db, code) {
  const r = await db
    .prepare('INSERT INTO seqs(room_code,v) VALUES(?,1) ON CONFLICT(room_code) DO UPDATE SET v=v+1 RETURNING v')
    .bind(code)
    .first();
  return Number(r.v);
}

async function auth(req, db) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) return { err: { error: 'no_token', status: 401 } };
  const dev = await db.prepare('SELECT * FROM devices WHERE token=?').bind(token).first();
  if (!dev) return { err: { error: 'bad_token', status: 401 } };
  if (Number(dev.revoked)) return { err: { error: 'revoked', status: 403 } };
  return { dev, token };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const responseHeaders = corsHeaders(req, env);
    const json = (body, status = 200) => jsonResponse(body, status, responseHeaders);
    const bad = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: responseHeaders });
    const db = env.DB;
    try {
      if (path === '/' || path === '/api/health') return json({ ok: true, service: 'rhythm-sync', time: Date.now() });


      /* ---------- SaaS: التسجيل ---------- */
      if (path === '/api/saas/register' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        if (!b) return bad('bad_body');
        const ip = req.headers.get('cf-connecting-ip') || 'unknown';
        const ipHash = await sha256Hex(ip);
        const now = Date.now();
        const registrationAttempts = await db.prepare('SELECT COUNT(*) AS n FROM saas_registration_attempts WHERE ip_hash=? AND attempted_at>?')
          .bind(ipHash,now-3600000).first();
        if (Number(registrationAttempts?.n || 0) >= 5) return bad('registration_rate_limited',429);
        await db.prepare('INSERT INTO saas_registration_attempts(ip_hash,attempted_at) VALUES(?,?)').bind(ipHash,now).run();
        const email = cleanEmail(b.email);
        const password = String(b.password || '');
        const displayName = cleanText(b.displayName, 100);
        const organizationName = cleanText(b.organizationName, 120);
        const hotelName = cleanText(b.hotelName || organizationName, 120);
        if (!email || !displayName || !organizationName || !hotelName) return bad('required_fields_missing');
        if (password.length < 10 || password.length > 200) return bad('password_10_to_200_chars');
        const exists = await db.prepare('SELECT id FROM saas_users WHERE email=?').bind(email).first();
        if (exists) return bad('email_already_registered', 409);
        const userId = crypto.randomUUID();
        const orgId = crypto.randomUUID();
        const hotelId = crypto.randomUUID();
        const membershipId = crypto.randomUUID();
        const subscriptionId = crypto.randomUUID();
        const salt = randHex(16);
        const hash = await passwordHash(password, salt);
        const slugBase = organizationName.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'organization';
        const slug = slugBase + '-' + randHex(4);
        const periodEnd = now + 14 * 86400000;
        const statements = [
          db.prepare('INSERT INTO saas_users(id,email,display_name,password_salt,password_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
            .bind(userId,email,displayName,salt,hash,'active',now,now),
          db.prepare('INSERT INTO saas_organizations(id,name,slug,status,created_at,updated_at) VALUES(?,?,?,?,?,?)')
            .bind(orgId,organizationName,slug,'active',now,now),
          db.prepare('INSERT INTO saas_hotels(id,organization_id,name,status,created_at,updated_at) VALUES(?,?,?,?,?,?)')
            .bind(hotelId,orgId,hotelName,'active',now,now),
          db.prepare('INSERT INTO saas_memberships(id,user_id,hotel_id,role,status,created_at) VALUES(?,?,?,?,?,?)')
            .bind(membershipId,userId,hotelId,'hotel_admin','active',now),
          db.prepare('INSERT INTO saas_subscriptions(id,organization_id,plan_id,status,starts_at,current_period_start,current_period_end,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(subscriptionId,orgId,'plan_starter','trialing',now,now,periodEnd,now,now)
        ];
        await db.batch(statements);
        const token = randHex(32);
        await db.prepare('INSERT INTO saas_sessions(id,user_id,token_hash,expires_at,created_at,last_seen_at) VALUES(?,?,?,?,?,?)')
          .bind(crypto.randomUUID(),userId,await sha256Hex(token),now+SAAS_SESSION_DAYS*86400000,now,now).run();
        return json({ok:true,token,expiresAt:now+SAAS_SESSION_DAYS*86400000,user:{id:userId,email,displayName},organization:{id:orgId,name:organizationName},hotel:{id:hotelId,name:hotelName,role:'hotel_admin'},subscription:{plan:'starter',status:'trialing',trialEndsAt:periodEnd}});
      }

      /* ---------- SaaS: تسجيل الدخول ---------- */
      if (path === '/api/saas/login' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        const email = cleanEmail(b?.email);
        const password = String(b?.password || '');
        if (!email || !password || password.length > 200) return bad('invalid_credentials', 401);
        const now = Date.now();
        const attempts = await db.prepare('SELECT COUNT(*) AS n FROM saas_auth_attempts WHERE email=? AND attempted_at>?')
          .bind(email,now-15*60000).first();
        if (Number(attempts?.n || 0) >= 8) return bad('too_many_attempts',429);
        const user = await db.prepare('SELECT * FROM saas_users WHERE email=?').bind(email).first();
        if (!user || user.status !== 'active') {
          await db.prepare('INSERT INTO saas_auth_attempts(email,attempted_at) VALUES(?,?)').bind(email,now).run();
          return bad('invalid_credentials',401);
        }
        const candidate = await passwordHash(password,user.password_salt);
        if (!safeEqual(candidate,user.password_hash)) {
          await db.prepare('INSERT INTO saas_auth_attempts(email,attempted_at) VALUES(?,?)').bind(email,now).run();
          return bad('invalid_credentials',401);
        }
        await db.prepare('DELETE FROM saas_auth_attempts WHERE email=?').bind(email).run();
        const token = randHex(32);
        const expiresAt = now+SAAS_SESSION_DAYS*86400000;
        await db.batch([
          db.prepare('INSERT INTO saas_sessions(id,user_id,token_hash,expires_at,created_at,last_seen_at) VALUES(?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),user.id,await sha256Hex(token),expiresAt,now,now),
          db.prepare('UPDATE saas_users SET last_login_at=?,updated_at=? WHERE id=?').bind(now,now,user.id)
        ]);
        return json({ok:true,token,expiresAt,user:{id:user.id,email:user.email,displayName:user.display_name}});
      }

      /* ---------- SaaS: إنشاء وإدارة فنادق المؤسسة ---------- */
      if (path === '/api/saas/hotels' && (req.method === 'GET' || req.method === 'POST')) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        if (req.method === 'GET') {
          const rows = await db.prepare(
            'SELECT h.id AS hotel_id,h.name AS hotel_name,h.organization_id,o.name AS organization_name,m.role ' +
            'FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id ' +
            'JOIN saas_organizations o ON o.id=h.organization_id ' +
            'WHERE m.user_id=? AND m.status=? AND h.status=? AND o.status=? ORDER BY h.name'
          ).bind(a.user.user_id,'active','active','active').all();
          return json({ok:true,hotels:rows.results||[]});
        }
        const b = await req.json().catch(() => null);
        const name = cleanText(b?.name,120);
        const organizationId = String(b?.organizationId || '');
        if (!name || !organizationId) return bad('hotel_name_and_organization_required');
        const owner = await db.prepare(
          'SELECT m.role,h.organization_id FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id ' +
          'WHERE m.user_id=? AND h.organization_id=? AND m.status=? AND h.status=?'
        ).bind(a.user.user_id,organizationId,'active','active').first();
        if (!owner || owner.role !== 'hotel_admin') return bad('organization_admin_required',403);
        const sub = await db.prepare(
          'SELECT p.hotel_limit,s.status,s.current_period_end FROM saas_subscriptions s ' +
          'JOIN saas_subscription_plans p ON p.id=s.plan_id WHERE s.organization_id=? ' +
          'ORDER BY s.created_at DESC LIMIT 1'
        ).bind(organizationId).first();
        if (!sub || !['trialing','active'].includes(sub.status) || Number(sub.current_period_end) <= Date.now()) {
          return bad('subscription_inactive',402);
        }
        const entitlement = await organizationWriteEntitlement(db,organizationId,a.user.user_id,null);
        if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension});
        const hotelId = crypto.randomUUID(), membershipId = crypto.randomUUID(), now = Date.now();
        const results = await db.batch([
          db.prepare(
            'INSERT INTO saas_hotels(id,organization_id,name,status,created_at,updated_at) ' +
            'SELECT ?,?,?,?, ?, ? WHERE ' +
            '(SELECT COUNT(*) FROM saas_hotels WHERE organization_id=? AND status=?) < ?'
          ).bind(hotelId,organizationId,name,'active',now,now,organizationId,'active',Number(sub.hotel_limit)),
          db.prepare(
            'INSERT INTO saas_memberships(id,user_id,hotel_id,role,status,created_at) ' +
            'SELECT ?,?,?,?, ?, ? WHERE EXISTS (SELECT 1 FROM saas_hotels WHERE id=? AND organization_id=?)'
          ).bind(membershipId,a.user.user_id,hotelId,'hotel_admin','active',now,hotelId,organizationId)
        ]);
        const created = Number(results?.[0]?.meta?.changes || 0) > 0;
        if (!created) return bad('plan_hotel_limit_reached',403,{hotelLimit:Number(sub.hotel_limit)});
        await db.prepare(
          'INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) ' +
          'VALUES(?,?,?,?,?,?,?,?,?)'
        ).bind(crypto.randomUUID(),organizationId,hotelId,a.user.user_id,'hotel.created','hotel',hotelId,JSON.stringify({name}),now).run();
        return json({ok:true,hotel:{id:hotelId,name,organizationId,role:'hotel_admin'},hotelLimit:Number(sub.hotel_limit)},201);
      }

      /* ---------- SaaS: تغيير باقة المؤسسة وتطبيق مهلة التخفيض ---------- */
      if (path === '/api/saas/subscription/change-plan' && req.method === 'POST') {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = await req.json().catch(() => null);
        if (!env.SAAS_BILLING_ADMIN_TOKEN || req.headers.get('x-rhythm-billing-token') !== env.SAAS_BILLING_ADMIN_TOKEN) {
          return bad('billing_provider_required',503);
        }
        const organizationId = String(b?.organizationId || '');
        const planCode = String(b?.planCode || '').trim().toLowerCase();
        if (!organizationId || !['starter','pro','enterprise'].includes(planCode)) return bad('organization_and_valid_plan_required');
        const owner = await db.prepare(
          'SELECT m.role FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id ' +
          'WHERE m.user_id=? AND h.organization_id=? AND m.status=? AND h.status=?'
        ).bind(a.user.user_id,organizationId,'active','active').first();
        if (!owner || owner.role !== 'hotel_admin') return bad('organization_admin_required',403);
        if (!(await subscriptionIsActive(db,organizationId))) return bad('subscription_inactive',402);
        const target = await db.prepare('SELECT id,hotel_limit,user_limit FROM saas_subscription_plans WHERE code=? AND is_active=1').bind(planCode).first();
        if (!target) return bad('plan_not_found',404);
        const current = await db.prepare(
          'SELECT s.id,s.plan_id,p.hotel_limit,p.user_limit FROM saas_subscriptions s ' +
          'JOIN saas_subscription_plans p ON p.id=s.plan_id WHERE s.organization_id=? ORDER BY s.created_at DESC LIMIT 1'
        ).bind(organizationId).first();
        if (!current) return bad('subscription_not_found',404);
        if (current.plan_id === target.id) return json({ok:true,planCode,unchanged:true});
        const now = Date.now(), graceEnd = now + 30*86400000;
        const hotelUsage = await db.prepare('SELECT COUNT(*) AS n FROM saas_hotels WHERE organization_id=? AND status=?').bind(organizationId,'active').first();
        const userUsage = await db.prepare(
          'SELECT COUNT(DISTINCT m.user_id) AS n FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id ' +
          'WHERE h.organization_id=? AND m.status=?'
        ).bind(organizationId,'active').first();
        const pendingUsage = await db.prepare(
          'SELECT COUNT(DISTINCT lower(i.email)) AS n FROM saas_invitations i ' +
          'JOIN saas_hotels h ON h.id=i.hotel_id WHERE h.organization_id=? AND i.accepted_at IS NULL AND i.expires_at>? ' +
          'AND NOT EXISTS (SELECT 1 FROM saas_users u JOIN saas_memberships m ON m.user_id=u.id ' +
          'JOIN saas_hotels mh ON mh.id=m.hotel_id WHERE mh.organization_id=? AND m.status=? AND lower(u.email)=lower(i.email))'
        ).bind(organizationId,now,organizationId,'active').first();
        const committedUsers = Number(userUsage?.n||0) + Number(pendingUsage?.n||0);
        const hotelExcess = Number(hotelUsage?.n||0) > Number(target.hotel_limit);
        const userExcess = committedUsers > Number(target.user_limit);
        const statements = [
          db.prepare('UPDATE saas_subscriptions SET plan_id=?,updated_at=? WHERE id=?').bind(target.id,now,current.id),
          db.prepare('DELETE FROM saas_limit_graces WHERE organization_id=?').bind(organizationId)
        ];
        if (hotelExcess) statements.push(db.prepare(
          'INSERT INTO saas_limit_graces(organization_id,dimension,limit_value,started_at,ends_at,source_subscription_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)'
        ).bind(organizationId,'hotels',Number(target.hotel_limit),now,graceEnd,current.id,now,now));
        if (userExcess) statements.push(db.prepare(
          'INSERT INTO saas_limit_graces(organization_id,dimension,limit_value,started_at,ends_at,source_subscription_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)'
        ).bind(organizationId,'users',Number(target.user_limit),now,graceEnd,current.id,now,now));
        statements.push(db.prepare(
          'INSERT INTO saas_audit_events(id,organization_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?)'
        ).bind(crypto.randomUUID(),organizationId,a.user.user_id,'subscription.plan_changed','subscription',current.id,JSON.stringify({
          fromPlanId:current.plan_id,toPlanId:target.id,hotelLimit:Number(target.hotel_limit),userLimit:Number(target.user_limit),
          excessHotels:hotelExcess,excessUsers:userExcess,graceEndsAt:(hotelExcess||userExcess)?graceEnd:null
        }),now));
        await db.batch(statements);
        return json({ok:true,planCode,gracePeriodDays:30,graceEndsAt:(hotelExcess||userExcess)?graceEnd:null,
          excess:{hotels:hotelExcess,users:userExcess},policy:'No data is deleted. Excess hotels and users become read-only after the grace period.'});
      }

      /* ---------- SaaS: بيانات المستخدم والفنادق المصرح بها ---------- */
      if (path === '/api/saas/me' && req.method === 'GET') {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const memberships = await db.prepare(
          'SELECT h.id AS hotel_id,h.name AS hotel_name,h.organization_id,o.name AS organization_name,m.role ' +
          'FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id ' +
          'JOIN saas_organizations o ON o.id=h.organization_id ' +
          'WHERE m.user_id=? AND m.status=? AND h.status=? AND o.status=? ORDER BY h.name'
        ).bind(a.user.user_id,'active','active','active').all();
        return json({ok:true,user:{id:a.user.user_id,email:a.user.email,displayName:a.user.display_name},hotels:memberships.results||[]});
      }

      /* ---------- SaaS: إنهاء الجلسة ---------- */
      if (path === '/api/saas/logout' && req.method === 'POST') {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        await db.prepare('UPDATE saas_sessions SET revoked_at=? WHERE id=?').bind(Date.now(),a.user.session_id).run();
        return json({ok:true});
      }


      /* ---------- SaaS: الحصر الميداني ---------- */
      if (['/api/saas/survey-zones','/api/saas/survey-records'].includes(path) && ['GET','POST','PATCH'].includes(req.method)) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error,a.err.status);
        const b = req.method === 'GET' ? null : await req.json().catch(() => null);
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') {
          const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId);
          if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension});
        }
        const isZones = path.endsWith('survey-zones');
        const canSurvey = ['hotel_admin','manager','engineer','technician'].includes(access.role);
        const canReview = ['hotel_admin','manager'].includes(access.role);
        if (req.method === 'GET') {
          if (isZones) {
            const rows = await db.prepare(
              'SELECT id,hotel_id,zone_code,name,description,sort_order,status,created_by,created_at,updated_at '+
              'FROM saas_survey_zones WHERE hotel_id=? ORDER BY sort_order,name'
            ).bind(hotelId).all();
            return json({ok:true,zones:rows.results||[]});
          }
          if (url.searchParams.get('summary') === '1') {
            const row = await db.prepare(
              'SELECT COUNT(*) AS total,'+
              "SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) AS draft,"+
              "SUM(CASE WHEN status='submitted' THEN 1 ELSE 0 END) AS submitted,"+
              "SUM(CASE WHEN status='reviewed' THEN 1 ELSE 0 END) AS reviewed,"+
              "SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) AS approved,"+
              "SUM(CASE WHEN status='changes_requested' THEN 1 ELSE 0 END) AS changes_requested,"+
              "SUM(CASE WHEN priority='urgent' THEN 1 ELSE 0 END) AS urgent "+
              'FROM saas_survey_records WHERE hotel_id=?'
            ).bind(hotelId).first();
            const total = Number(row?.total || 0);
            return json({ok:true,summary:{
              total,draft:Number(row?.draft||0),submitted:Number(row?.submitted||0),
              reviewed:Number(row?.reviewed||0),approved:Number(row?.approved||0),
              changes_requested:Number(row?.changes_requested||0),urgent:Number(row?.urgent||0)
            }});
          }
          const zoneId = String(url.searchParams.get('zoneId')||'');
          const status = String(url.searchParams.get('status')||'');
          const priority = String(url.searchParams.get('priority')||'');
          const search = String(url.searchParams.get('q')||'').trim().slice(0,120);
          const page = Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize = Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const clauses = ['r.hotel_id=?'], params = [hotelId];
          if (zoneId) { clauses.push('r.zone_id=?'); params.push(zoneId); }
          if (['draft','submitted','reviewed','changes_requested','approved'].includes(status)) { clauses.push('r.status=?'); params.push(status); }
          if (['low','normal','high','urgent'].includes(priority)) { clauses.push('r.priority=?'); params.push(priority); }
          if (search) {
            clauses.push('(instr(lower(COALESCE(r.sign_code,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.category,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.subcategory,\'\')),lower(?))>0 OR instr(lower(COALESCE(z.name,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.location,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.sub_location,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.material,\'\')),lower(?))>0 OR instr(lower(COALESCE(r.notes,\'\')),lower(?))>0)');
            params.push(...Array(8).fill(search));
          }
          const where = clauses.join(' AND ');
          const totalRow = await db.prepare('SELECT COUNT(*) AS n FROM saas_survey_records r JOIN saas_survey_zones z ON z.id=r.zone_id AND z.hotel_id=r.hotel_id WHERE '+where).bind(...params).first();
          const rows = await db.prepare(
            'SELECT r.id,r.hotel_id,r.zone_id,z.name AS zone_name,r.sign_code,r.category,r.subcategory,r.location,r.sub_location,r.sign_point,'+
            'r.width,r.height,r.depth,r.measurement_unit,r.material,r.lighting,r.power_point,r.visibility_distance,r.priority,r.status,'+
            'r.assigned_to,r.notes,r.latitude,r.longitude,r.created_by,r.created_at,r.updated_at '+
            'FROM saas_survey_records r JOIN saas_survey_zones z ON z.id=r.zone_id AND z.hotel_id=r.hotel_id '+
            'WHERE '+where+' ORDER BY CASE r.priority WHEN \'urgent\' THEN 0 WHEN \'high\' THEN 1 WHEN \'normal\' THEN 2 ELSE 3 END,r.sign_code LIMIT ? OFFSET ?'
          ).bind(...params,pageSize,(page-1)*pageSize).all();
          const records=rows.results||[];
          if(records.length){
            const recordIds=records.map(record=>record.id);
            const photoRows=await db.prepare(
              'SELECT id,survey_record_id,photo_type,caption,uploaded_by,created_at FROM saas_survey_photos WHERE hotel_id=? AND survey_record_id IN ('+recordIds.map(()=>'?').join(',')+') ORDER BY created_at'
            ).bind(hotelId,...recordIds).all();
            const photosByRecord=new Map();
            for(const photo of photoRows.results||[]){
              if(!photosByRecord.has(photo.survey_record_id))photosByRecord.set(photo.survey_record_id,[]);
              photosByRecord.get(photo.survey_record_id).push(photo);
            }
            for(const record of records)record.photos=photosByRecord.get(record.id)||[];
          }
          return json({ok:true,records,pagination:{page,pageSize,total:Number(totalRow?.n||0),totalPages:Math.ceil(Number(totalRow?.n||0)/pageSize)}});
        }
        if (isZones) {
          if (req.method !== 'POST' || !canSurvey) return bad('role_forbidden',403);
          const zoneCode=cleanText(b?.zoneCode,40), name=cleanText(b?.name,120);
          if (!zoneCode || !name) return bad('zone_code_and_name_required');
          const id=crypto.randomUUID(), now=Date.now();
          try {
            await db.prepare('INSERT INTO saas_survey_zones(id,hotel_id,zone_code,name,description,sort_order,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?, ?,?,?)')
              .bind(id,hotelId,zoneCode,name,cleanText(b?.description,1000),Math.max(0,Number(b?.sortOrder)||0),'active',a.user.user_id,now,now).run();
          } catch(e) {
            if (String(e?.message||'').toLowerCase().includes('unique')) return bad('zone_code_already_exists',409);
            throw e;
          }
          await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'survey_zone.created','survey_zone',id,JSON.stringify({zoneCode,name}),now).run();
          return json({ok:true,zone:{id,hotelId,zoneCode,name,status:'active'}},201);
        }
        if (req.method === 'PATCH' && b?.status === undefined) {
          if (!canSurvey) return bad('role_forbidden',403);
          const recordId=String(b?.recordId||'');
          if (!recordId) return bad('record_id_required');
          const current=await db.prepare(
            'SELECT id,zone_id,sign_code,category,subcategory,location,sub_location,sign_point,width,height,depth,measurement_unit,material,lighting,power_point,visibility_distance,priority,assigned_to,notes,latitude,longitude '+
            'FROM saas_survey_records WHERE id=? AND hotel_id=?'
          ).bind(recordId,hotelId).first();
          if (!current) return bad('survey_record_not_found',404);
          const zoneId=b?.zoneId===undefined?current.zone_id:String(b.zoneId||'');
          if (!zoneId) return bad('survey_zone_required');
          if (b?.zoneId!==undefined) {
            const zone=await db.prepare('SELECT id FROM saas_survey_zones WHERE id=? AND hotel_id=? AND status=?').bind(zoneId,hotelId,'active').first();
            if (!zone) return bad('survey_zone_not_found',404);
          }
          const value=(key,old,max)=>b?.[key]===undefined?old:cleanText(b[key],max);
          const signCode=value('signCode',current.sign_code,80);
          const category=value('category',current.category,80);
          const location=value('location',current.location,180);
          if (!signCode || !category || !location) return bad('sign_code_category_and_location_required');
          const assigned=b?.assignedTo===undefined?current.assigned_to:(b.assignedTo?String(b.assignedTo):null);
          if (assigned) {
            const member=await db.prepare('SELECT user_id FROM saas_memberships WHERE user_id=? AND hotel_id=? AND status=?').bind(assigned,hotelId,'active').first();
            if (!member) return bad('assignee_not_hotel_member',400);
          }
          const numeric=(v,old)=>v===undefined?old:(v===null||v===''?null:Number(v));
          const width=numeric(b?.width,current.width),height=numeric(b?.height,current.height),depth=numeric(b?.depth,current.depth),visibility=numeric(b?.visibilityDistance,current.visibility_distance);
          const latitude=numeric(b?.latitude,current.latitude),longitude=numeric(b?.longitude,current.longitude);
          if ([width,height,depth].some(v=>v!==null&&(!Number.isFinite(v)||v<=0)) ||
              (visibility!==null&&(!Number.isFinite(visibility)||visibility<0)) ||
              [latitude,longitude].some(v=>v!==null&&!Number.isFinite(v)) ||
              (latitude!==null&&(latitude < -90 || latitude > 90)) ||
              (longitude!==null&&(longitude < -180 || longitude > 180))) return bad('invalid_measurements_or_coordinates');
          const lighting=b?.lighting===undefined?current.lighting:(['none','internal','external','reflective','other'].includes(b.lighting)?b.lighting:null);
          const priority=b?.priority===undefined?current.priority:(['low','normal','high','urgent'].includes(b.priority)?b.priority:null);
          const unit=b?.measurementUnit===undefined?current.measurement_unit:(['mm','cm','m'].includes(b.measurementUnit)?b.measurementUnit:null);
          if (!priority || !unit) return bad('invalid_priority_or_measurement_unit');
          const next={
            zone_id:zoneId,sign_code:signCode,category,subcategory:value('subcategory',current.subcategory,80),
            location,sub_location:value('subLocation',current.sub_location,160),sign_point:value('signPoint',current.sign_point,160),
            width,height,depth,measurement_unit:unit,material:value('material',current.material,120),lighting,
            power_point:value('powerPoint',current.power_point,160),visibility_distance:visibility,priority,
            assigned_to:assigned,notes:value('notes',current.notes,2000),latitude,longitude
          };
          const changed=Object.keys(next).filter(k=>String(next[k]??'')!==String(current[k]??''));
          if (!changed.length) return json({ok:true,recordId,updated:false});
          try {
            await db.prepare('UPDATE saas_survey_records SET zone_id=?,sign_code=?,category=?,subcategory=?,location=?,sub_location=?,sign_point=?,width=?,height=?,depth=?,measurement_unit=?,material=?,lighting=?,power_point=?,visibility_distance=?,priority=?,assigned_to=?,notes=?,latitude=?,longitude=?,updated_at=? WHERE id=? AND hotel_id=?')
              .bind(next.zone_id,next.sign_code,next.category,next.subcategory,next.location,next.sub_location,next.sign_point,next.width,next.height,next.depth,next.measurement_unit,next.material,next.lighting,next.power_point,next.visibility_distance,next.priority,next.assigned_to,next.notes,next.latitude,next.longitude,Date.now(),recordId,hotelId).run();
          } catch(e) {
            if (String(e?.message||'').toLowerCase().includes('unique')) return bad('sign_code_already_exists',409);
            throw e;
          }
          await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'survey_record.updated','survey_record',recordId,JSON.stringify({changedFields:changed}),Date.now()).run();
          return json({ok:true,recordId,updated:true,changedFields:changed});
        }
        if (req.method === 'PATCH') {
          if (!canReview) return bad('role_forbidden',403);
          const recordId=String(b?.recordId||''), status=['draft','submitted','reviewed','changes_requested','approved'].includes(b?.status)?b.status:null;
          if (!recordId || !status) return bad('record_id_and_valid_status_required');
          const current=await db.prepare('SELECT id,status FROM saas_survey_records WHERE id=? AND hotel_id=?').bind(recordId,hotelId).first();
          if (!current) return bad('survey_record_not_found',404);
          await db.batch([
            db.prepare('UPDATE saas_survey_records SET status=?,updated_at=? WHERE id=? AND hotel_id=?').bind(status,Date.now(),recordId,hotelId),
            db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'survey_record.status_changed','survey_record',recordId,JSON.stringify({previousStatus:current.status,status}),Date.now())
          ]);
          return json({ok:true,status});
        }
        if (!canSurvey) return bad('role_forbidden',403);
        const zoneId=String(b?.zoneId||''), signCode=cleanText(b?.signCode,80), category=cleanText(b?.category,80), location=cleanText(b?.location,180);
        if (!zoneId || !signCode || !category || !location) return bad('zone_sign_code_category_and_location_required');
        const zone=await db.prepare('SELECT id FROM saas_survey_zones WHERE id=? AND hotel_id=? AND status=?').bind(zoneId,hotelId,'active').first();
        if (!zone) return bad('survey_zone_not_found',404);
        const assigned=b?.assignedTo?String(b.assignedTo):null;
        if (assigned) {
          const member=await db.prepare('SELECT user_id FROM saas_memberships WHERE user_id=? AND hotel_id=? AND status=?').bind(assigned,hotelId,'active').first();
          if (!member) return bad('assignee_not_hotel_member',400);
        }
        const numeric=(v)=>v===undefined||v===null||v===''?null:Number(v);
        const width=numeric(b?.width), height=numeric(b?.height), depth=numeric(b?.depth), visibility=numeric(b?.visibilityDistance);
        if ([width,height,depth].some(v=>v!==null&&(!Number.isFinite(v)||v<=0)) || (visibility!==null&&(!Number.isFinite(visibility)||visibility<0))) return bad('invalid_measurements');
        const lighting=['none','internal','external','reflective','other'].includes(b?.lighting)?b.lighting:null;
        const priority=['low','normal','high','urgent'].includes(b?.priority)?b.priority:'normal';
        const id=crypto.randomUUID(), now=Date.now();
        try {
          await db.prepare('INSERT INTO saas_survey_records(id,hotel_id,zone_id,sign_code,category,subcategory,location,sub_location,sign_point,width,height,depth,measurement_unit,material,lighting,power_point,visibility_distance,priority,status,assigned_to,notes,latitude,longitude,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
            .bind(id,hotelId,zoneId,signCode,category,cleanText(b?.subcategory,80),location,cleanText(b?.subLocation,160),cleanText(b?.signPoint,160),width,height,depth,['mm','cm','m'].includes(b?.measurementUnit)?b.measurementUnit:'cm',cleanText(b?.material,120),lighting,cleanText(b?.powerPoint,160),visibility,priority,'draft',assigned,cleanText(b?.notes,2000),numeric(b?.latitude),numeric(b?.longitude),a.user.user_id,now,now).run();
        } catch(e) {
          if (String(e?.message||'').toLowerCase().includes('unique')) return bad('sign_code_already_exists',409);
          throw e;
        }
        await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
          .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'survey_record.created','survey_record',id,JSON.stringify({zoneId,signCode,category,assignedTo:assigned}),now).run();
        return json({ok:true,record:{id,hotelId,zoneId,signCode,category,location,priority,status:'draft',assignedTo:assigned}},201);
      }

      /* ---------- SaaS: سجل أصول الفندق ---------- */
      if (path === '/api/saas/assets' && ['GET','POST','PATCH'].includes(req.method)) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'POST' ? await req.json().catch(() => null) : null;
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if (req.method === 'PATCH') {
          if (!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
          const assetId=String(b?.assetId||'');
          const current=await db.prepare('SELECT id,asset_code,name,category,location,status,notes FROM saas_assets WHERE id=? AND hotel_id=?').bind(assetId,hotelId).first();
          if(!current) return bad('asset_not_found',404);
          const assetCode=b?.assetCode===undefined?current.asset_code:cleanText(b.assetCode,80);
          const name=b?.name===undefined?current.name:cleanText(b.name,160);
          const category=b?.category===undefined?current.category:cleanText(b.category,80);
          const location=b?.location===undefined?current.location:cleanText(b.location,160);
          const notes=b?.notes===undefined?current.notes:cleanText(b.notes,1000);
          const status=b?.status===undefined?current.status:(['active','damaged','under_maintenance','retired'].includes(b.status)?b.status:null);
          if(!assetCode||!name||!status) return bad('valid_asset_code_name_and_status_required');
          try {
            await db.prepare('UPDATE saas_assets SET asset_code=?,name=?,category=?,location=?,status=?,notes=?,updated_at=? WHERE id=? AND hotel_id=?')
              .bind(assetCode,name,category,location,status,notes,Date.now(),assetId,hotelId).run();
          } catch(e) {
            if(String(e?.message||'').toLowerCase().includes('unique')) return bad('asset_code_already_exists',409);
            throw e;
          }
          await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'asset.updated','asset',assetId,JSON.stringify({status}),Date.now()).run();
          return json({ok:true,asset:{id:assetId,hotelId,assetCode,name,category,location,status,notes}});
        }
        if (req.method === 'GET') {
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='hotel_id=? AND (?=\'\' OR asset_code LIKE ? OR name LIKE ? OR category LIKE ? OR location LIKE ? OR status LIKE ?)';
          const params=[hotelId,q,like,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_assets WHERE '+where).bind(...params).first();
          const rows = await db.prepare(
            'SELECT id,asset_code,name,category,location,status,notes,created_at,updated_at FROM saas_assets WHERE '+where+' ORDER BY asset_code LIMIT ? OFFSET ?'
          ).bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,assets:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (!['hotel_admin','manager','engineer','technician'].includes(access.role)) return bad('role_forbidden',403);
        const assetCode=cleanText(b?.assetCode,80),name=cleanText(b?.name,160);
        if(!assetCode||!name) return bad('asset_code_and_name_required');
        const count=await db.prepare('SELECT COUNT(*) AS n FROM saas_assets a JOIN saas_hotels h ON h.id=a.hotel_id WHERE h.organization_id=?').bind(access.organization_id).first();
        const sub=await db.prepare(
          'SELECT p.asset_limit,s.status,s.current_period_end FROM saas_subscriptions s JOIN saas_subscription_plans p ON p.id=s.plan_id WHERE s.organization_id=? ORDER BY s.created_at DESC LIMIT 1'
        ).bind(access.organization_id).first();
        if(!sub||!['trialing','active'].includes(sub.status)||Number(sub.current_period_end)<=Date.now()) return bad('subscription_inactive',402);
        if(Number(count?.n||0)>=Number(sub.asset_limit||0)) return bad('plan_asset_limit_reached',403);
        const id=crypto.randomUUID(),now=Date.now();
        try {
          await db.prepare('INSERT INTO saas_assets(id,hotel_id,asset_code,name,category,location,status,notes,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
            .bind(id,hotelId,assetCode,name,cleanText(b?.category,80),cleanText(b?.location,160),'active',cleanText(b?.notes,1000),a.user.user_id,now,now).run();
        } catch(e) {
          if(String(e?.message||'').toLowerCase().includes('unique')) return bad('asset_code_already_exists',409);
          throw e;
        }
        return json({ok:true,asset:{id,hotelId,assetCode,name,status:'active'}});
      }

      /* ---------- SaaS: مهام الفندق ---------- */
      if (path === '/api/saas/tasks' && ['GET','POST','PATCH'].includes(req.method)) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'GET' ? null : await req.json().catch(() => null);
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if (req.method === 'PATCH') {
          if (!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
          const taskId=String(b?.taskId||''), status=['open','in_progress','blocked','completed','cancelled'].includes(b?.status)?b.status:null;
          if(!taskId||!status) return bad('task_id_and_valid_status_required');
          const task=await db.prepare('SELECT id,status,assigned_user_id FROM saas_tasks WHERE id=? AND hotel_id=?').bind(taskId,hotelId).first();
          if(!task) return bad('task_not_found',404);
          const assigned=b?.assignedUserId===undefined?undefined:(b.assignedUserId?String(b.assignedUserId):null);
          if(assigned){const member=await db.prepare('SELECT id FROM saas_memberships WHERE user_id=? AND hotel_id=? AND status=?').bind(assigned,hotelId,'active').first();if(!member)return bad('assignee_not_hotel_member',400);}
          const now=Date.now();
          const update=assigned!==undefined
            ? db.prepare('UPDATE saas_tasks SET status=?,assigned_user_id=?,updated_at=? WHERE id=? AND hotel_id=?').bind(status,assigned,now,taskId,hotelId)
            : db.prepare('UPDATE saas_tasks SET status=?,updated_at=? WHERE id=? AND hotel_id=?').bind(status,now,taskId,hotelId);
          const metadata={previousStatus:task.status,status,previousAssigneeId:task.assigned_user_id||null,assigneeId:assigned===undefined?(task.assigned_user_id||null):assigned};
          await db.batch([
            update,
            db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'task.updated','task',taskId,JSON.stringify(metadata),now)
          ]);
          return json({ok:true});
        }
        if (req.method === 'GET') {
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='hotel_id=? AND (?=\'\' OR title LIKE ? OR description LIKE ? OR status LIKE ? OR priority LIKE ?)';
          const params=[hotelId,q,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_tasks WHERE '+where).bind(...params).first();
          const rows = await db.prepare(
            'SELECT id,title,description,priority,status,assigned_user_id,due_at,related_asset_id,created_by,created_at,updated_at ' +
            'FROM saas_tasks WHERE '+where+' ORDER BY CASE priority WHEN \'urgent\' THEN 0 WHEN \'high\' THEN 1 WHEN \'normal\' THEN 2 ELSE 3 END, due_at LIMIT ? OFFSET ?'
          ).bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,tasks:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
        const title = cleanText(b?.title,160);
        if (!title) return bad('task_title_required');
        const priority = ['low','normal','high','urgent'].includes(b?.priority) ? b.priority : 'normal';
        const dueAt = b?.dueAt ? Number(b.dueAt) : null;
        const assigned = b?.assignedUserId ? String(b.assignedUserId) : null;
        if (assigned) {
          const member = await db.prepare('SELECT id FROM saas_memberships WHERE user_id=? AND hotel_id=? AND status=?')
            .bind(assigned,hotelId,'active').first();
          if (!member) return bad('assignee_not_hotel_member',400);
        }
        if (b?.relatedAssetId) {
          const related = await db.prepare('SELECT id FROM saas_assets WHERE id=? AND hotel_id=?').bind(String(b.relatedAssetId),hotelId).first();
          if (!related) return bad('related_asset_not_found_for_hotel',404);
        }
        const id = crypto.randomUUID(), now = Date.now();
        await db.prepare(
          'INSERT INTO saas_tasks(id,hotel_id,title,description,priority,status,assigned_user_id,due_at,related_asset_id,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)'
        ).bind(id,hotelId,title,cleanText(b?.description,2000),priority,'open',assigned,Number.isFinite(dueAt)?dueAt:null,cleanText(b?.relatedAssetId,100),a.user.user_id,now,now).run();
        await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
          .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'task.created','task',id,JSON.stringify({priority,assignedUserId:assigned,dueAt:Number.isFinite(dueAt)?dueAt:null}),now).run();
        return json({ok:true,task:{id,hotelId,title,priority,status:'open',assignedUserId:assigned,dueAt:Number.isFinite(dueAt)?dueAt:null}});
      }

      /* ---------- SaaS: طلبات الشراء ---------- */
      if (path === '/api/saas/purchase-requests' && ['GET','POST','PATCH'].includes(req.method)) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'GET' ? null : await req.json().catch(() => null);
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if (req.method === 'PATCH') {
          if (!['hotel_admin','manager'].includes(access.role)) return bad('role_forbidden',403);
          const requestId=String(b?.requestId||''), next=String(b?.status||'');
          if(!requestId||!['approved','rejected','ordered','received'].includes(next)) return bad('request_id_and_valid_status_required');
          const current=await db.prepare('SELECT status FROM saas_purchase_requests WHERE id=? AND hotel_id=?').bind(requestId,hotelId).first();
          if(!current) return bad('purchase_request_not_found',404);
          const transitions={submitted:['approved','rejected'],approved:['ordered'],ordered:['received']};
          if(!(transitions[current.status]||[]).includes(next)) return bad('invalid_purchase_status_transition',409);
          const now=Date.now();
          await db.batch([
            db.prepare('UPDATE saas_purchase_requests SET status=?,reviewed_by=?,reviewed_at=?,updated_at=? WHERE id=? AND hotel_id=?').bind(next,a.user.user_id,now,now,requestId,hotelId),
            db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'purchase_request.status_changed','purchase_request',requestId,JSON.stringify({previousStatus:current.status,status:next}),now)
          ]);
          return json({ok:true,status:next});
        }
        if (req.method === 'GET') {
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='r.hotel_id=? AND (?=\'\' OR r.request_number LIKE ? OR r.status LIKE ? OR r.reason LIKE ? OR EXISTS (SELECT 1 FROM saas_purchase_request_details d WHERE d.request_id=r.id AND d.supplier LIKE ?) OR EXISTS (SELECT 1 FROM saas_purchase_request_items i WHERE i.request_id=r.id AND i.description LIKE ?))';
          const params=[hotelId,q,like,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_purchase_requests r WHERE '+where).bind(...params).first();
          const rows = await db.prepare('SELECT r.*,(SELECT d.supplier FROM saas_purchase_request_details d WHERE d.request_id=r.id) AS supplier FROM saas_purchase_requests r WHERE '+where+' ORDER BY r.created_at DESC LIMIT ? OFFSET ?').bind(...params,pageSize,offset).all();
          const requests=rows.results||[];
          const requestIds=requests.map(r=>r.id);
          let requestItems=[];
          if(requestIds.length){
            const marks=requestIds.map(()=>'?').join(',');
            const itemRows=await db.prepare('SELECT id,request_id,description,quantity,unit,estimated_unit_price_minor,related_asset_id FROM saas_purchase_request_items WHERE request_id IN ('+marks+') ORDER BY request_id,id').bind(...requestIds).all();
            requestItems=itemRows.results||[];
          }
          const itemsByRequest={};
          for(const item of requestItems){
            if(!itemsByRequest[item.request_id])itemsByRequest[item.request_id]=[];
            itemsByRequest[item.request_id].push(item);
          }
          for(const request of requests)request.items=itemsByRequest[request.id]||[];
          const total=Number(totalRow?.n||0);
          return json({ok:true,requests,pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
        const items = Array.isArray(b?.items) ? b.items.slice(0,100) : [];
        if (!items.length) return bad('request_items_required');
        const valid = items.map(x=>({description:cleanText(x?.description,240),quantity:Number(x?.quantity),unit:cleanText(x?.unit,30),price:x?.estimatedUnitPriceMinor==null?null:Number(x.estimatedUnitPriceMinor),asset:cleanText(x?.relatedAssetId,100)}));
        if (valid.some(x=>!x.description || !Number.isFinite(x.quantity) || x.quantity<=0 || (x.price!==null && (!Number.isInteger(x.price)||x.price<0)))) return bad('invalid_request_item');
        for (const item of valid) {
          if (item.asset) {
            const related = await db.prepare('SELECT id FROM saas_assets WHERE id=? AND hotel_id=?').bind(item.asset,hotelId).first();
            if (!related) return bad('purchase_item_asset_not_found_for_hotel',404);
          }
        }
        const count = await db.prepare('SELECT COUNT(*) AS n FROM saas_purchase_requests WHERE hotel_id=?').bind(hotelId).first();
        const requestNumber = 'PR-' + String(Number(count?.n||0)+1).padStart(5,'0');
        const id=crypto.randomUUID(),now=Date.now();
        const statements=[db.prepare('INSERT INTO saas_purchase_requests(id,hotel_id,request_number,status,priority,reason,requested_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
          .bind(id,hotelId,requestNumber,'submitted',['low','normal','high','urgent'].includes(b?.priority)?b.priority:'normal',cleanText(b?.reason,1000),a.user.user_id,now,now)];
        statements.push(db.prepare('INSERT INTO saas_purchase_request_details(request_id,supplier) VALUES(?,?)').bind(id,cleanText(b?.supplier,160)));
        for (const item of valid) statements.push(db.prepare('INSERT INTO saas_purchase_request_items(id,request_id,description,quantity,unit,estimated_unit_price_minor,related_asset_id) VALUES(?,?,?,?,?,?,?)')
          .bind(crypto.randomUUID(),id,item.description,item.quantity,item.unit,item.price,item.asset));
        statements.push(db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
          .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'purchase_request.created','purchase_request',id,JSON.stringify({requestNumber,status:'submitted',itemCount:valid.length}),now));
        await db.batch(statements);
        return json({ok:true,request:{id,hotelId,requestNumber,status:'submitted',items:valid}});
      }

      /* ---------- SaaS: ضمان الأصول ---------- */
      if (path === '/api/saas/warranties' && ['GET','POST','PATCH'].includes(req.method)) {
        const a=await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b=req.method==='POST'?await req.json().catch(()=>null):null;
        const hotelId=String(req.method==='GET'?url.searchParams.get('hotelId')||'':b?.hotelId||'');
        const access=await hotelAccess(db,a.user.user_id,hotelId);
        if(!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if(req.method==='PATCH'){
          if(!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
          const warrantyId=String(b?.warrantyId||'');
          const current=await db.prepare('SELECT id,asset_id,supplier,reference_number,starts_at,expires_at,notes FROM saas_asset_warranties WHERE id=? AND hotel_id=?').bind(warrantyId,hotelId).first();
          if(!current) return bad('warranty_not_found',404);
          const startsAt=b?.startsAt===undefined?current.starts_at:(b.startsAt===null||b.startsAt===''?null:Number(b.startsAt));
          const expiresAt=b?.expiresAt===undefined?current.expires_at:(b.expiresAt===null||b.expiresAt===''?null:Number(b.expiresAt));
          if((startsAt!==null&&!Number.isFinite(startsAt))||(expiresAt!==null&&!Number.isFinite(expiresAt))||(startsAt!==null&&expiresAt!==null&&expiresAt<startsAt)) return bad('invalid_warranty_dates');
          const supplier=b?.supplier===undefined?current.supplier:cleanText(b.supplier,160);
          const referenceNumber=b?.referenceNumber===undefined?current.reference_number:cleanText(b.referenceNumber,120);
          const notes=b?.notes===undefined?current.notes:cleanText(b.notes,1000);
          await db.prepare('UPDATE saas_asset_warranties SET supplier=?,reference_number=?,starts_at=?,expires_at=?,notes=?,updated_at=? WHERE id=? AND hotel_id=?')
            .bind(supplier,referenceNumber,startsAt,expiresAt,notes,Date.now(),warrantyId,hotelId).run();
          await db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'warranty.updated','warranty',warrantyId,JSON.stringify({assetId:current.asset_id,expiresAt}),Date.now()).run();
          return json({ok:true,warranty:{id:warrantyId,hotelId,assetId:current.asset_id,startsAt,expiresAt,supplier,referenceNumber,notes}});
        }
        if(req.method==='GET'){
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='w.hotel_id=? AND (?=\'\' OR a.asset_code LIKE ? OR a.name LIKE ? OR w.supplier LIKE ? OR w.reference_number LIKE ?)';
          const params=[hotelId,q,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_asset_warranties w JOIN saas_assets a ON a.id=w.asset_id AND a.hotel_id=w.hotel_id WHERE '+where).bind(...params).first();
          const rows=await db.prepare(
            'SELECT w.id,w.asset_id,a.asset_code,a.name AS asset_name,w.supplier,w.reference_number,w.starts_at,w.expires_at,w.notes FROM saas_asset_warranties w JOIN saas_assets a ON a.id=w.asset_id AND a.hotel_id=w.hotel_id WHERE '+where+' ORDER BY w.expires_at LIMIT ? OFFSET ?'
          ).bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,warranties:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if(!['hotel_admin','manager','engineer'].includes(access.role)) return bad('role_forbidden',403);
        const assetId=String(b?.assetId||'');
        const asset=await db.prepare('SELECT id FROM saas_assets WHERE id=? AND hotel_id=?').bind(assetId,hotelId).first();
        if(!asset) return bad('asset_not_found_for_hotel',404);
        const startsAt=b?.startsAt?Number(b.startsAt):null,expiresAt=b?.expiresAt?Number(b.expiresAt):null;
        if((startsAt!==null&&!Number.isFinite(startsAt))||(expiresAt!==null&&!Number.isFinite(expiresAt))||(startsAt!==null&&expiresAt!==null&&expiresAt<startsAt)) return bad('invalid_warranty_dates');
        const id=crypto.randomUUID(),now=Date.now();
        await db.prepare('INSERT INTO saas_asset_warranties(id,hotel_id,asset_id,supplier,reference_number,starts_at,expires_at,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
          .bind(id,hotelId,assetId,cleanText(b?.supplier,160),cleanText(b?.referenceNumber,120),startsAt,expiresAt,cleanText(b?.notes,1000),now,now).run();
        return json({ok:true,warranty:{id,hotelId,assetId,startsAt,expiresAt}});
      }

      /* ---------- SaaS: الصيانة ---------- */
      if (path === '/api/saas/maintenance' && ['GET','POST','PATCH'].includes(req.method)) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'GET' ? null : await req.json().catch(() => null);
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if (req.method === 'PATCH') {
          if (!['hotel_admin','manager','engineer','technician'].includes(access.role)) return bad('role_forbidden',403);
          const recordId=String(b?.recordId||''), status=['open','scheduled','in_progress','completed','cancelled'].includes(b?.status)?b.status:null;
          if(!recordId||!status) return bad('maintenance_id_and_valid_status_required');
          const record=await db.prepare('SELECT id,status,action_taken,assigned_to,completed_at FROM saas_maintenance WHERE id=? AND hotel_id=?').bind(recordId,hotelId).first();
          if(!record) return bad('maintenance_record_not_found',404);
          const transitions={open:['scheduled','in_progress','cancelled'],scheduled:['open','in_progress','cancelled'],in_progress:['scheduled','completed','cancelled'],completed:['open'],cancelled:['open']};
          if(record.status!==status&&!(transitions[record.status]||[]).includes(status)) return bad('invalid_maintenance_status_transition',409);
          const assigned=b?.assignedTo?String(b.assignedTo):null;
          if(assigned){const member=await db.prepare('SELECT id FROM saas_memberships WHERE user_id=? AND hotel_id=? AND status=?').bind(assigned,hotelId,'active').first();if(!member)return bad('assignee_not_hotel_member',400);}
          const now=Date.now(), completedAt=status==='completed'?now:(record.status==='completed'?null:record.completed_at);
          const actionTaken=b?.actionTaken===undefined?record.action_taken:cleanText(b.actionTaken,2000);
          await db.batch([
            db.prepare('UPDATE saas_maintenance SET status=?,action_taken=?,assigned_to=COALESCE(?,assigned_to),completed_at=?,updated_at=? WHERE id=? AND hotel_id=?')
              .bind(status,actionTaken,assigned,completedAt,now,recordId,hotelId),
            db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
              .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'maintenance.updated','maintenance',recordId,JSON.stringify({previousStatus:record.status,status,assignedTo:assigned||record.assigned_to||null}),now)
          ]);
          return json({ok:true,status});
        }
        if (req.method === 'GET') {
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='m.hotel_id=? AND (?=\'\' OR a.asset_code LIKE ? OR a.name LIKE ? OR m.issue_description LIKE ? OR m.status LIKE ?)';
          const params=[hotelId,q,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_maintenance m JOIN saas_assets a ON a.id=m.asset_id AND a.hotel_id=m.hotel_id WHERE '+where).bind(...params).first();
          const rows = await db.prepare('SELECT m.* FROM saas_maintenance m JOIN saas_assets a ON a.id=m.asset_id AND a.hotel_id=m.hotel_id WHERE '+where+' ORDER BY m.created_at DESC LIMIT ? OFFSET ?').bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,records:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (!['hotel_admin','manager','engineer','technician'].includes(access.role)) return bad('role_forbidden',403);
        const assetId=cleanText(b?.assetId,100);
        const issue=cleanText(b?.issueDescription,2000);
        const asset = assetId ? await db.prepare('SELECT id FROM saas_assets WHERE id=? AND hotel_id=?').bind(assetId,hotelId).first() : null;
        if (!asset) return bad('asset_not_found_for_hotel',404);
        const type=['preventive','corrective','inspection'].includes(b?.maintenanceType)?b.maintenanceType:'corrective';
        if (!assetId || !issue) return bad('asset_and_issue_required');
        const id=crypto.randomUUID(),now=Date.now();
        await db.batch([
          db.prepare('INSERT INTO saas_maintenance(id,hotel_id,asset_id,maintenance_type,status,issue_description,reported_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(id,hotelId,assetId,type,'open',issue,a.user.user_id,now,now),
          db.prepare('INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'maintenance.created','maintenance',id,JSON.stringify({assetId,maintenanceType:type,status:'open'}),now)
        ]);
        return json({ok:true,record:{id,hotelId,assetId,maintenanceType:type,status:'open'}});
      }


      /* ---------- SaaS: سجل العمليات والتدقيق ---------- */
      if (path === '/api/saas/audit-events' && req.method === 'GET') {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error,a.err.status);
        const hotelId = String(url.searchParams.get('hotelId') || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (!['hotel_admin','manager'].includes(access.role)) return bad('role_forbidden',403);
        const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
        const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'20',10)||20));
        const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
        const where='e.hotel_id=? AND (?=\'\' OR e.action LIKE ? OR e.entity_type LIKE ? OR e.entity_id LIKE ? OR u.display_name LIKE ? OR u.email LIKE ?)';
        const params=[hotelId,q,like,like,like,like,like];
        const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_audit_events e LEFT JOIN saas_users u ON u.id=e.actor_user_id WHERE '+where).bind(...params).first();
        const rows=await db.prepare(
          'SELECT e.id,e.action,e.entity_type,e.entity_id,e.metadata_json,e.created_at,u.display_name AS actor_name,u.email AS actor_email '+
          'FROM saas_audit_events e LEFT JOIN saas_users u ON u.id=e.actor_user_id WHERE '+where+
          ' ORDER BY e.created_at DESC,e.id DESC LIMIT ? OFFSET ?'
        ).bind(...params,pageSize,offset).all();
        const total=Number(totalRow?.n||0);
        return json({ok:true,events:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
      }

      /* ---------- SaaS: إدارة أعضاء الفندق ---------- */
      if (path === '/api/saas/members' && (req.method === 'GET' || req.method === 'POST')) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'POST' ? await req.json().catch(() => null) : null;
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (req.method !== 'GET' && !(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        if (req.method !== 'GET') { const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId); if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension}); }
        if (req.method === 'GET') {
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='m.hotel_id=? AND (?=\'\' OR u.display_name LIKE ? OR u.email LIKE ? OR m.role LIKE ? OR m.status LIKE ?)';
          const params=[hotelId,q,like,like,like,like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_memberships m JOIN saas_users u ON u.id=m.user_id WHERE '+where).bind(...params).first();
          const rows = await db.prepare(
            'SELECT m.id AS membership_id,m.user_id,m.role,m.status,m.created_at,u.email,u.display_name ' +
            'FROM saas_memberships m JOIN saas_users u ON u.id=m.user_id ' +
            'WHERE '+where+' ORDER BY CASE m.role WHEN \'hotel_admin\' THEN 0 WHEN \'manager\' THEN 1 ELSE 2 END,u.display_name LIMIT ? OFFSET ?'
          ).bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,members:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (access.role !== 'hotel_admin') return bad('role_forbidden',403);
        const membershipId = String(b?.membershipId || '');
        const action = String(b?.action || '');
        const target = await db.prepare(
          'SELECT id,user_id,role,status FROM saas_memberships WHERE id=? AND hotel_id=?'
        ).bind(membershipId,hotelId).first();
        if (!target) return bad('member_not_found',404);
        if (target.user_id === a.user.user_id) return bad('cannot_change_own_membership',403);
        if (action === 'role') {
          const role = ['manager','engineer','technician','viewer'].includes(b?.role) ? b.role : null;
          if (!role) return bad('invalid_member_role');
          if (target.role === 'hotel_admin') {
            const admins = await db.prepare(
              'SELECT COUNT(*) AS n FROM saas_memberships WHERE hotel_id=? AND role=? AND status=?'
            ).bind(hotelId,'hotel_admin','active').first();
            if (Number(admins?.n||0) <= 1) return bad('cannot_remove_last_hotel_admin',409);
          }
          await db.prepare('UPDATE saas_memberships SET role=? WHERE id=? AND hotel_id=?')
            .bind(role,membershipId,hotelId).run();
        } else if (action === 'suspend' || action === 'activate') {
          if (target.role === 'hotel_admin' && action === 'suspend') {
            const admins = await db.prepare(
              'SELECT COUNT(*) AS n FROM saas_memberships WHERE hotel_id=? AND role=? AND status=?'
            ).bind(hotelId,'hotel_admin','active').first();
            if (Number(admins?.n||0) <= 1) return bad('cannot_suspend_last_hotel_admin',409);
          }
          await db.prepare('UPDATE saas_memberships SET status=? WHERE id=? AND hotel_id=?')
            .bind(action === 'suspend' ? 'suspended' : 'active',membershipId,hotelId).run();
        } else {
          return bad('invalid_member_action');
        }
        return json({ok:true});
      }

      /* ---------- SaaS: دعوة موظف للفندق ---------- */
      if (path === '/api/saas/invitations' && (req.method === 'GET' || req.method === 'POST')) {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = req.method === 'POST' ? await req.json().catch(() => null) : null;
        const hotelId = String(req.method === 'GET' ? url.searchParams.get('hotelId') || '' : b?.hotelId || '');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (!['hotel_admin','manager'].includes(access.role)) return bad('role_forbidden',403);
        if (req.method === 'GET') {
          if (access.role !== 'hotel_admin') return bad('role_forbidden',403);
          const page=Math.max(1,Number.parseInt(url.searchParams.get('page')||'1',10)||1);
          const pageSize=Math.min(100,Math.max(1,Number.parseInt(url.searchParams.get('pageSize')||'50',10)||50));
          const offset=(page-1)*pageSize, q=cleanText(url.searchParams.get('q'),100), like='%'+q+'%';
          const where='hotel_id=? AND (?=\'\' OR email LIKE ? OR role LIKE ? OR CASE WHEN accepted_at IS NOT NULL THEN \'accepted\' WHEN expires_at<=? THEN \'expired\' ELSE \'pending\' END LIKE ?)';
          const params=[hotelId,q,like,like,Date.now(),like];
          const totalRow=await db.prepare('SELECT COUNT(*) AS n FROM saas_invitations WHERE '+where).bind(...params).first();
          const rows=await db.prepare('SELECT id,email,role,expires_at,accepted_at,created_at FROM saas_invitations WHERE '+where+' ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(...params,pageSize,offset).all();
          const total=Number(totalRow?.n||0);
          return json({ok:true,invitations:rows.results||[],pagination:{page,pageSize,total,totalPages:Math.ceil(total/pageSize)}});
        }
        if (!(await subscriptionIsActive(db,access.organization_id))) return bad('subscription_inactive',402);
        const entitlement = await organizationWriteEntitlement(db,access.organization_id,a.user.user_id,hotelId);
        if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension});
        const email=cleanEmail(b?.email);
        const role=['manager','engineer','technician','viewer'].includes(b?.role)?b.role:null;
        if(!email||!role) return bad('valid_email_and_role_required');
        if (access.role === 'manager' && role === 'manager') return bad('manager_cannot_invite_manager',403);
        const sub=await db.prepare(
          'SELECT p.user_limit,s.status,s.current_period_end FROM saas_subscriptions s JOIN saas_subscription_plans p ON p.id=s.plan_id '+
          'WHERE s.organization_id=? ORDER BY s.created_at DESC LIMIT 1'
        ).bind(access.organization_id).first();
        if(!sub||!['trialing','active'].includes(sub.status)||Number(sub.current_period_end)<=Date.now()) return bad('subscription_inactive',402);
        const usage=await db.prepare(
          'SELECT COUNT(DISTINCT m.user_id) AS n FROM saas_memberships m JOIN saas_hotels h ON h.id=m.hotel_id WHERE h.organization_id=? AND m.status=?'
        ).bind(access.organization_id,'active').first();
        const pending=await db.prepare(
          'SELECT COUNT(DISTINCT lower(i.email)) AS n FROM saas_invitations i JOIN saas_hotels h ON h.id=i.hotel_id ' +
          'WHERE h.organization_id=? AND i.accepted_at IS NULL AND i.expires_at>? ' +
          'AND NOT EXISTS (SELECT 1 FROM saas_users u JOIN saas_memberships m ON m.user_id=u.id ' +
          'JOIN saas_hotels mh ON mh.id=m.hotel_id WHERE mh.organization_id=? AND m.status=? AND lower(u.email)=lower(i.email))'
        ).bind(access.organization_id,Date.now(),access.organization_id,'active').first();
        if(Number(usage?.n||0)+Number(pending?.n||0)>=Number(sub.user_limit)) return bad('plan_user_limit_reached',403);
        const existing=await db.prepare('SELECT id FROM saas_users WHERE email=?').bind(email).first();
        if(existing){
          const member=await db.prepare('SELECT id FROM saas_memberships WHERE user_id=? AND hotel_id=?').bind(existing.id,hotelId).first();
          if(member) return bad('already_hotel_member',409);
        }
        const rawToken=randHex(32),id=crypto.randomUUID(),now=Date.now(),expiresAt=now+7*86400000;
        await db.prepare('INSERT INTO saas_invitations(id,hotel_id,email,role,token_hash,expires_at,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)')
          .bind(id,hotelId,email,role,await sha256Hex(rawToken),expiresAt,a.user.user_id,now).run();
        return json({ok:true,invitation:{id,email,role,expiresAt,token:rawToken},note:'يظهر رمز الدعوة مرة واحدة فقط. أرسله للموظف عبر قناة آمنة.'});
      }

      /* ---------- SaaS: إلغاء دعوة معلقة ---------- */
      if (path === '/api/saas/invitations' && req.method === 'DELETE') {
        const a = await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = await req.json().catch(() => null);
        const hotelId = String(b?.hotelId || '');
        const invitationId = String(b?.invitationId || '');
        if (!hotelId || !invitationId) return bad('hotel_and_invitation_required');
        const access = await hotelAccess(db,a.user.user_id,hotelId);
        if (!access) return bad('hotel_access_denied',403);
        if (!['hotel_admin','manager'].includes(access.role)) return bad('role_forbidden',403);
        const invitation = await db.prepare(
          'SELECT id,email FROM saas_invitations WHERE id=? AND hotel_id=? AND accepted_at IS NULL AND expires_at>?'
        ).bind(invitationId,hotelId,Date.now()).first();
        if (!invitation) return bad('pending_invitation_not_found',404);
        if (access.role === 'manager') {
          const own = await db.prepare('SELECT id FROM saas_invitations WHERE id=? AND created_by=?').bind(invitationId,a.user.user_id).first();
          if (!own) return bad('role_forbidden',403);
        }
        const now = Date.now();
        await db.batch([
          db.prepare('DELETE FROM saas_invitations WHERE id=? AND hotel_id=? AND accepted_at IS NULL').bind(invitationId,hotelId),
          db.prepare(
            'INSERT INTO saas_audit_events(id,organization_id,hotel_id,actor_user_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)'
          ).bind(crypto.randomUUID(),access.organization_id,hotelId,a.user.user_id,'invitation.cancelled','invitation',invitationId,JSON.stringify({}),now)
        ]);
        return json({ok:true,cancelled:true});
      }

      /* ---------- SaaS: قبول دعوة ---------- */
      if (path === '/api/saas/invitations/accept' && req.method === 'POST') {
        const a=await saasAuth(req,db);
        if (a.err) return bad(a.err.error, a.err.status);
        const b=await req.json().catch(()=>null);
        const rawToken=String(b?.token||'');
        if(rawToken.length<32||rawToken.length>128) return bad('invalid_invitation',400);
        const invitation=await db.prepare(
          'SELECT * FROM saas_invitations WHERE token_hash=? AND accepted_at IS NULL AND expires_at>?'
        ).bind(await sha256Hex(rawToken),Date.now()).first();
        if(!invitation) return bad('invitation_invalid_or_expired',404);
        if(String(invitation.email).toLowerCase()!==String(a.user.email).toLowerCase()) return bad('invitation_email_mismatch',403);
        const hotel=await hotelAccess(db,a.user.user_id,invitation.hotel_id);
        if(hotel) return bad('already_hotel_member',409);
        const invitationHotel=await db.prepare('SELECT organization_id FROM saas_hotels WHERE id=? AND status=?').bind(invitation.hotel_id,'active').first();
        if(!invitationHotel || !(await subscriptionIsActive(db,invitationHotel.organization_id))) return bad('subscription_inactive',402);
        const entitlement = await organizationWriteEntitlement(db,invitationHotel.organization_id,a.user.user_id,invitation.hotel_id);
        if (!entitlement.allowed) return bad(entitlement.reason,403,{dimension:entitlement.dimension});
        const id=crypto.randomUUID(),now=Date.now();
        const prior=await db.prepare('SELECT id FROM saas_memberships WHERE user_id=? AND hotel_id=?')
          .bind(a.user.user_id,invitation.hotel_id).first();
        const membershipWrite=prior
          ? db.prepare('UPDATE saas_memberships SET role=?,status=?,created_at=? WHERE id=?')
              .bind(invitation.role,'active',now,prior.id)
          : db.prepare('INSERT INTO saas_memberships(id,user_id,hotel_id,role,status,created_at) VALUES(?,?,?,?,?,?)')
              .bind(id,a.user.user_id,invitation.hotel_id,invitation.role,'active',now);
        await db.batch([
          membershipWrite,
          db.prepare('UPDATE saas_invitations SET accepted_at=? WHERE id=? AND accepted_at IS NULL').bind(now,invitation.id)
        ]);
        return json({ok:true,hotelId:invitation.hotel_id,role:invitation.role});
      }

      /* ---------- إنشاء غرفة ---------- */
      if (path === '/api/room' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        const pin = cleanPin(b?.pin);
        if (!pin) return bad('pin_4_to_8_digits');
        const name = String(b?.name || '').slice(0, 80);
        const deviceName = String(b?.deviceName || 'جهاز').slice(0, 60);
        let code = newCode();
        for (let i = 0; i < 5; i++) {
          const clash = await db.prepare('SELECT code FROM rooms WHERE code=?').bind(code).first();
          if (!clash) break;
          code = newCode();
        }
        const salt = randHex(16);
        const hash = await pinHash(pin, salt);
        const now = Date.now();
        await db.prepare('INSERT INTO rooms(code,name,pin_salt,pin_hash,created_at) VALUES(?,?,?,?,?)')
          .bind(code, name, salt, hash, now).run();
        const deviceId = crypto.randomUUID();
        const token = randHex(24);
        await db.prepare('INSERT INTO devices(id,room_code,name,token,created_at,last_seen,revoked) VALUES(?,?,?,?,?,?,0)')
          .bind(deviceId, code, deviceName, token, now, now).run();
        return json({ ok: true, code, deviceId, token, name, maxPayload: MAX_PAYLOAD, maxChanges: MAX_CHANGES });
      }

      /* ---------- الانضمام ---------- */
      if (path === '/api/join' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        const code = String(b?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        const pin = cleanPin(b?.pin);
        if (!code || !pin) return bad('code_and_pin_required');
        const now = Date.now();
        const fails = await db.prepare('SELECT COUNT(*) AS n FROM joinfails WHERE room_code=? AND ts>?')
          .bind(code, now - JOIN_FAIL_WINDOW).first();
        if (Number(fails.n) >= JOIN_FAIL_MAX) return bad('too_many_tries', 429);
        const room = await db.prepare('SELECT * FROM rooms WHERE code=?').bind(code).first();
        if (!room) {
          await db.prepare('INSERT INTO joinfails(room_code,ts) VALUES(?,?)').bind(code, now).run();
          return bad('not_found', 404);
        }
        const hash = await pinHash(pin, room.pin_salt);
        if (hash !== room.pin_hash) {
          await db.prepare('INSERT INTO joinfails(room_code,ts) VALUES(?,?)').bind(code, now).run();
          return bad('wrong_pin', 403);
        }
        const deviceName = String(b?.deviceName || 'جهاز').slice(0, 60);
        const deviceId = crypto.randomUUID();
        const token = randHex(24);
        await db.prepare('INSERT INTO devices(id,room_code,name,token,created_at,last_seen,revoked) VALUES(?,?,?,?,?,?,0)')
          .bind(deviceId, code, deviceName, token, now, now).run();
        return json({ ok: true, code, deviceId, token, name: room.name || '', maxPayload: MAX_PAYLOAD, maxChanges: MAX_CHANGES });
      }

      /* ---------- المزامنة ---------- */
      if (path === '/api/sync' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return bad(a.err.error, a.err.status);
        const { dev } = a;
        const b = await req.json().catch(() => null);
        if (!b) return bad('bad_body');
        const since = Math.max(0, Number(b.since) || 0);
        const incoming = Array.isArray(b.changes) ? b.changes : [];
        const changes = incoming.slice(0, MAX_CHANGES);
        const code = dev.room_code;
        const now = Date.now();
        let applied = 0;
        const results = [];
        const countRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM items WHERE room_code=?').bind(code).first();
        let itemCount = Number(countRow.n) || 0;
        for (const c of changes) {
          const kind = c.kind === 'hotel' ? 'hotel' : 'sign';
          const id = String(c.id || '').slice(0, 80);
          if (!id) {
            results.push({ kind, id, status: 'bad_id' });
            continue;
          }
          const upd = Math.min(Math.max(0, Number(c.upd) || 0), now + 864e5);
          const deleted = c.deleted ? 1 : 0;
          const payload = deleted ? null : JSON.stringify(c.payload ?? null);
          if (payload && payload.length > MAX_PAYLOAD) {
            results.push({ kind, id, status: 'too_large', size: payload.length, max: MAX_PAYLOAD });
            continue;
          }
          const cur = await db.prepare('SELECT upd,payload,deleted FROM items WHERE room_code=? AND kind=? AND item_id=?')
            .bind(code, kind, id).first();
          if (cur && Number(cur.upd) >= upd) {
            results.push({
              kind, id, status: 'newer', upd: Number(cur.upd), deleted: !!Number(cur.deleted),
              payload: cur.payload ? JSON.parse(cur.payload) : null,
            });
            continue;
          }
          if (!cur && itemCount >= MAX_ITEMS) {
            results.push({ kind, id, status: 'room_full' });
            continue;
          }
          const seq = await nextSeq(env.DB, code);
          await db.prepare(
            'INSERT INTO items(room_code,kind,item_id,payload,upd,seq,deleted) VALUES(?,?,?,?,?,?,?) ' +
            'ON CONFLICT(room_code,kind,item_id) DO UPDATE SET payload=excluded.payload,upd=excluded.upd,seq=excluded.seq,deleted=excluded.deleted'
          ).bind(code, kind, id, payload, upd, seq, deleted).run();
          if (!cur) itemCount++;
          applied++;
          results.push({ kind, id, status: 'applied', upd, seq });
        }
        const rows = await db.prepare(
          'SELECT kind,item_id,payload,upd,seq,deleted FROM items WHERE room_code=? AND seq>? ORDER BY seq ASC LIMIT ?'
        ).bind(code, since, PULL_LIMIT).all();
        const out = (rows.results || []).map((r) => ({
          kind: r.kind, id: r.item_id, upd: Number(r.upd), seq: Number(r.seq), deleted: !!Number(r.deleted),
          payload: r.payload ? JSON.parse(r.payload) : null,
        }));
        const top = out.length ? out[out.length - 1].seq : since;
        await db.prepare('UPDATE devices SET last_seen=? WHERE id=?').bind(now, dev.id).run();
        return json({
          ok: true, seq: top, applied, results,
          maxPayload: MAX_PAYLOAD, maxChanges: MAX_CHANGES,
          notProcessed: Math.max(0, incoming.length - changes.length),
          changes: out, serverTime: now,
        });
      }

      /* ---------- تغيير الرقم السري ---------- */
      if (path === '/api/pin' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = await req.json().catch(() => null);
        const oldPin = cleanPin(b?.oldPin);
        const newPin = cleanPin(b?.newPin);
        if (!oldPin || !newPin) return bad('pin_4_to_8_digits');
        const room = await db.prepare('SELECT * FROM rooms WHERE code=?').bind(a.dev.room_code).first();
        if (!room) return bad('not_found', 404);
        const hash = await pinHash(oldPin, room.pin_salt);
        if (hash !== room.pin_hash) return bad('wrong_pin', 403);
        const salt = randHex(16);
        await db.prepare('UPDATE rooms SET pin_salt=?, pin_hash=? WHERE code=?')
          .bind(salt, await pinHash(newPin, salt), room.code).run();
        return json({ ok: true });
      }

      /* ---------- الأجهزة ---------- */
      if (path === '/api/devices' && req.method === 'GET') {
        const a = await auth(req, env.DB);
        if (a.err) return bad(a.err.error, a.err.status);
        const rows = await db.prepare('SELECT id,name,created_at,last_seen,revoked FROM devices WHERE room_code=? ORDER BY created_at ASC')
          .bind(a.dev.room_code).all();
        return json({ ok: true, me: a.dev.id, devices: rows.results || [] });
      }
      if (path === '/api/devices/revoke' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return bad(a.err.error, a.err.status);
        const b = await req.json().catch(() => null);
        const id = String(b?.deviceId || '');
        if (!id) return bad('device_required');
        await db.prepare('UPDATE devices SET revoked=1 WHERE id=? AND room_code=?').bind(id, a.dev.room_code).run();
        return json({ ok: true });
      }
      if (path === '/api/leave' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return bad(a.err.error, a.err.status);
        await db.prepare('UPDATE devices SET revoked=1 WHERE id=?').bind(a.dev.id).run();
        return json({ ok: true });
      }

      return bad('not_found', 404);
    } catch (e) {
      return json({ ok: false, error: 'server_error' }, 500);
    }
  },
};
