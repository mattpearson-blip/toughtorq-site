# Public website analytics

Status: implementation in progress on feature/public-site-analytics-20261130.

## Authorized scope

Matt authorized public visitor analytics for JAM Torque and ToughTorq, plus accepted quote and distributor inquiry events. Existing operational records and customer workflows stay authoritative.

- Vercel Web Analytics page views for verified public routes only.
- Exclude CRM/admin, technician/customer/distributor portals, authentication, private document/share/label routes and internal pages; strip query strings and fragments.
- Count inquiries only after the existing handler confirms durable acceptance, not on clicks, failed validation, honeypots or thank-you-page reloads.
- Send static event names and allowlisted categorical fields only. Never send names, email addresses, phone numbers, company names, free-text content, request numbers or submission IDs as analytics properties.
- Preserve all existing lead capture, validation and error behavior. Analytics failure must not turn an accepted inquiry into a failed form.
- No database migration, live form submission, customer communication, accounting changes, or plan upgrades are part of validation.

## Verification and release

Test public and private navigation and event payloads using synthetic fixtures; verify each accepted/failed submission boundary; run scoped checks, lint and build. Publish to a narrow feature branch, require exact-head preview build success, refresh main before merge, then verify production domains and analytics collection. Record final deployment and dashboard evidence in the PR.
