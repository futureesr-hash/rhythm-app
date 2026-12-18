# RHYTHM Hotels — New-build hotel projects and signage procurement workflow

**Status:** Product workflow specification for review.
**Target:** Staging only. This document does not create live hotel projects, supplier accounts, RFQs or purchase orders.

## 1. New-build pipeline

RHYTHM Central must support hotels that are under construction or pre-opening, separately from operational hotel tenants.

Project stages:
1. Lead / opportunity
2. Hotel project registered
3. Design and brand standards received
4. Site survey / drawing review
5. Signage schedule and quantity take-off
6. Technical specifications and material selection
7. Budget estimate
8. Supplier RFQ issued
9. Supplier quotations received
10. Technical and commercial evaluation
11. Client approval / purchase authorization
12. Purchase order / fabrication
13. Delivery and installation
14. Snagging / inspection
15. Handover and asset registration
16. Warranty and maintenance handover

A project may contain multiple buildings, zones, packages and phases. Project status must not be confused with the hotel's operational status. A hotel can be a pre-opening project and later transition to an active Hotel Portal without losing its project history.

## 2. New hotel project record

Required fields:
- Project code, hotel / development name, owner or developer, operator/brand (if known).
- Country, city, site address, project contacts and authorized client users.
- Project stage, planned opening date, project manager, target milestones.
- Scope packages (external signage, internal wayfinding, room identification, safety/regulatory, decorative/signage elements).
- Drawing/specification revision register and approval status.
- Site access constraints, survey dates, construction-phase notes.
- Commercial currency, budget range (optional), tax/commercial assumptions.
- Confidentiality classification and document access list.

Do not fabricate project facts. Unknown details remain blank or marked pending confirmation.

## 3. Signage survey and quantity take-off

The project workspace should allow:
- Import/review of architectural plans and zone schedules (document handling is a separately secured capability).
- Create buildings, floors, zones and locations in a project hierarchy.
- Record every sign point with unique project reference, sign type, wording/language, dimensions, quantity, mounting method, illumination/power, material/finish, visibility/distance, accessibility/safety notes and installation constraints.
- Attach site photos, marked-up drawing references and technical notes.
- Group sign points into procurement packages and supplier lots.
- Track each line through draft, surveyed, technically reviewed, approved-for-pricing and revised.
- Maintain revision history; a changed quantity/specification after RFQ must create a revision/addendum, not silently overwrite a supplier's quoted basis.

The existing Wayfinding survey remains usable. Project sign points can originate from survey records, but conversion to a permanent hotel asset occurs only at approved handover/commissioning.

## 4. Supplier directory and RFQ process

RHYTHM Central maintains a supplier directory with:
- Legal/trading name, supplier category and capabilities.
- Contact person, business email/phone, country/currency.
- Product/material capabilities, certifications and relevant references.
- Approved / pending / suspended status and internal notes.
- Conflict-of-interest declaration and last verification date where applicable.

RFQ lifecycle:
1. Procurement manager selects approved suppliers for a project package.
2. System generates a controlled RFQ package with scope, quantities, drawings/specification revision, delivery/site terms, response deadline and required quote format.
3. Each supplier receives a separate invitation and access to only its RFQ package. Supplier accounts/invitation security must be implemented before any external access is enabled.
4. Supplier submits quotation lines: unit price, currency, taxes, lead time, validity, exclusions, alternatives, warranty, payment terms, delivery and installation costs, attachments and clarifications.
5. Procurement locks/submits the quotation and records received timestamp and revision. Changes after submission create a new revision.
6. Clarification questions and answers are logged and shared fairly with all invited bidders when they affect the common scope.
7. Late, declined and no-response suppliers are recorded distinctly.

Never expose one supplier's price, commercial terms, documents or identity-specific notes to another supplier.

## 5. Bid comparison and recommendation

Comparison must normalize line items while preserving the original supplier quotation:
- Technical compliance: compliant / conditional / non-compliant, with evaluator notes.
- Unit and extended price, currency, tax, freight, installation, tooling/sample costs and total evaluated cost.
- Delivery/production lead time and milestone fit.
- Warranty duration and coverage.
- Quote validity, payment terms, exclusions and deviations.
- Supplier qualification and relevant delivery record.

The system may calculate comparable totals only when currency, tax basis and included/excluded costs are explicit. It must not silently compare different currencies or assume tax treatment. Show unresolved differences prominently.

Evaluation outputs:
- Side-by-side comparison matrix.
- Technical evaluation and commercial evaluation as separate sections.
- Clarification log and quote revision history.
- Evaluation score/weighting configurable by RHYTHM and disclosed to authorized evaluators.
- Recommendation with rationale; no automatic supplier award.
- Approval trail from procurement/project manager and authorized client approver where required.

Award is a controlled decision. A purchase order is created only after authorized approval and must reference the selected quote revision, scope revision, quantities, price, currency, delivery terms and approvals.

## 6. Client visibility and permissions

- RHYTHM platform admin: tenant/project setup and platform configuration.
- RHYTHM project manager: project scope, milestones, survey and client approvals.
- RHYTHM estimator/engineer: technical schedule, take-off, specifications and technical review.
- RHYTHM procurement: supplier directory, RFQs, quotations and comparison.
- RHYTHM approver: commercial approval within assigned limits.
- Client/developer viewer or approver: only the project's approved scope, progress, clarification requests and approval tasks.
- Supplier user (future phase): only its own assigned RFQs, own submissions and shared clarifications.

Supplier access is not part of the current live platform and must not be simulated by publishing private RFQ URLs. Implement expiring, revocable, single-use invitation tokens stored hashed, authenticated supplier membership and server-side project/RFQ authorization before enabling external supplier accounts.

## 7. Reports and dashboard

New-build project dashboard:
- Projects by stage and target opening date.
- Survey completion and sign count by package / building / zone.
- Lines pending technical review or client approval.
- RFQs open, closing soon, received, late and no-response.
- Technical non-compliance and unresolved clarifications.
- Quotation coverage (number of valid bids per package).
- Estimated budget vs evaluated offers (only where comparable).
- Awarded packages, long-lead items and delivery/installation milestones.
- Risks, overdue actions and handover readiness.

Reports:
- Signage quantity schedule / BOQ.
- RFQ invitation pack and addenda.
- Supplier quotation register.
- Technical compliance matrix.
- Commercial bid comparison.
- Approval and award record.
- Delivery, installation, snagging and handover schedule.

## 8. Data model additions for a later reviewed migration

Reuse existing project/task/purchase request foundations where appropriate. Proposed entities (names are logical, not applied DDL):
- `saas_development_projects`: hotel/development identity, stage, owner/operator, opening date and project manager.
- `saas_project_packages`: scope lots, building/zone coverage and procurement package.
- `saas_project_sign_points`: versioned sign-point take-off linked to survey records where applicable.
- `saas_project_documents`: private document metadata and revision/permission mapping.
- `saas_suppliers`: controlled supplier directory and qualification state.
- `saas_rfq_events` / `saas_rfqs`: RFQ issue, deadline, status, invitees and scope revision.
- `saas_rfq_suppliers`: per-supplier invitation and response state.
- `saas_supplier_quotes` and `saas_supplier_quote_lines`: immutable quote revisions and priced lines.
- `saas_rfq_clarifications`: question, answer, visibility and timestamps.
- `saas_quote_evaluations`: technical/commercial evaluation, score and evaluator.
- `saas_award_approvals`: decision, authority, rationale and audit trail.

Every project/supplier/quote record must be organization- and project-scoped. Enforce foreign keys and server-side authorization; keep supplier commercial submissions private. DDL and endpoint implementation require separate additive Staging PRs after checking current migrations and backup.

## 9. Acceptance criteria

1. RHYTHM can register a new-build project without creating a false operational hotel or live tenant portal.
2. Project hierarchy supports buildings, zones, sign points and multiple procurement packages.
3. Sign schedule supports quantities, specifications, photos/drawing references and revision history.
4. A BOQ can be generated from approved-for-pricing sign points with traceable source lines.
5. An RFQ can be issued to multiple suppliers with identical controlled scope revision and deadline.
6. Each supplier can access only its own invitation and quotation (once secure supplier portal is implemented).
7. Quotation revisions, late responses, clarifications and exclusions remain traceable.
8. Technical compliance is evaluated separately from commercial price.
9. Currency/tax/freight/installation assumptions are explicit in comparison; no misleading auto-ranking.
10. Award and purchase order require authorized approval and retain quote/scope revision references.
11. On handover, approved installed signs can be explicitly converted/linked to permanent hotel assets with warranty records.
12. All work remains Staging-only until separately approved; no supplier emails or client invitations are sent by this documentation change.

## 10. Delivery sequence

A. Project workspace + project stage dashboard.
B. Building/zone/sign-point schedule + BOQ export and revision control.
C. Supplier directory + internal RFQ drafting/issue tracking.
D. Secure supplier portal + quote submission.
E. Technical/commercial evaluation + approval and award.
F. Purchase order, delivery, installation, snagging and handover to hotel assets.

Each unit is a separate reviewed PR with tests, tenant/project isolation checks and rollback notes. No Production changes are included.
