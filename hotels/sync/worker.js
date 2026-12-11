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
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization',
  'access-control-max-age': '86400',
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
  });
const bad = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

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
  if (!token) return { err: bad('no_token', 401) };
  const dev = await db.prepare('SELECT * FROM devices WHERE token=?').bind(token).first();
  if (!dev) return { err: bad('bad_token', 401) };
  if (Number(dev.revoked)) return { err: bad('revoked', 403) };
  return { dev, token };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const db = env.DB;
    try {
      if (path === '/' || path === '/api/health') return json({ ok: true, service: 'rhythm-sync', time: Date.now() });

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
        if (a.err) return a.err;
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
        if (a.err) return a.err;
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
        if (a.err) return a.err;
        const rows = await db.prepare('SELECT id,name,created_at,last_seen,revoked FROM devices WHERE room_code=? ORDER BY created_at ASC')
          .bind(a.dev.room_code).all();
        return json({ ok: true, me: a.dev.id, devices: rows.results || [] });
      }
      if (path === '/api/devices/revoke' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return a.err;
        const b = await req.json().catch(() => null);
        const id = String(b?.deviceId || '');
        if (!id) return bad('device_required');
        await db.prepare('UPDATE devices SET revoked=1 WHERE id=? AND room_code=?').bind(id, a.dev.room_code).run();
        return json({ ok: true });
      }
      if (path === '/api/leave' && req.method === 'POST') {
        const a = await auth(req, env.DB);
        if (a.err) return a.err;
        await db.prepare('UPDATE devices SET revoked=1 WHERE id=?').bind(a.dev.id).run();
        return json({ ok: true });
      }

      return bad('not_found', 404);
    } catch (e) {
      return json({ ok: false, error: 'server_error', detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};
