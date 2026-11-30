# ToughTorq public website analytics

Release and activation evidence: [PR #27](https://github.com/mattpearson-blip/toughtorq-site/pull/27).

## Open the visitor report

[ToughTorq in Vercel](https://vercel.com/mattpearson-2245s-projects/toughtorq-site-2) → Analytics → Production → choose a date range.

Public domains: toughtorq.com and www.toughtorq.com. The known manufacturer, product, quote, contact and distributor-information pages are eligible; distributor login and unknown routes are excluded.

## Accepted inquiry events

| Event | Existing form |
| --- | --- |
| quote_request_submitted | Request a quote |
| distributor_application_submitted | Become a distributor |
| distributor_inquiry_submitted | Find a distributor |
| contact_inquiry_submitted | General contact |

All four events are recorded only after the existing JAM relay confirms a successful durable capture with a submission ID. Honeypots, invalid forms and relay failures do not count. Thank-you page views and reloads are not conversions.

The optional analytics work runs after the response using Next.js after(). Scheduling or delivery failure cannot change the successful form redirect or create another lead. The analytics SDK receives fixed event names with no custom properties, plus minimal visitor headers; no cookies, raw Referer, contact details, company names, free text or submission IDs are forwarded to analytics. Server events require the exact clean production /api/form-submit URL.

## Visitor data and privacy

Only verified public marketing and catalog routes on the production domains are eligible. The code does not report CRM, technician/customer/distributor portals, authentication, private documents, labels, certificates, internal routes, or unknown routes. New public routes must be added to the explicit allowlist.

URLs are reduced to approved origins and paths. Query strings and fragments are removed, and explicit route metadata avoids deriving dimension names from query parameters. A filter checks the current location for every event, including after client navigation leaves a public page.

The collector reads incoming document.referrer separately from its URL filter. To avoid sending private links or personal values through that field, a document is excluded when its incoming referrer has a query, fragment, credentials, a private first-party path, or a non-root external path. Empty and origin-only referrals remain measurable. This deliberately gives up some attribution coverage for safer reporting.

The root document uses strict-origin referral policy. Existing stricter policies remain intact. Existing request metadata may therefore retain the source origin rather than its complete path.

Analytics is an approximate traffic report. Blocking software, bot filtering, browser restrictions, the public-route policy, and safe-referrer exclusions can reduce observed traffic. Existing CRM inquiry records remain the source of truth for accepted leads.

## Platform setup and verification

Use the existing Vercel team mattpearson-2245s-projects. Select the site project, open Analytics, enable basic Web Analytics, and keep the project’s access to System Environment Variables enabled. No new secret or user data field is required. Custom events depend on the existing Vercel plan; this change does not purchase Analytics Plus or upgrade a plan.

Collection starts only after the enabled project is deployed with this integration. Open the production site in a normal browser, confirm an analytics request succeeds, then check Analytics with Production selected. Do not submit a fake live lead merely to test a conversion count.

Application tests use synthetic form responses and mocked/intercepted analytics delivery. They cover public/private navigation, URL/referrer redaction, failed/honeypot submissions, successful acceptance, and analytics failure containment. The release PR records exact test output, build SHA, platform activation, and final deployment evidence.

## Maintenance

@vercel/analytics is pinned at 2.0.1. The supported React adapter is intentional: explicit public path/route metadata keeps arbitrary query keys out of route dimensions. Recheck this privacy contract before changing adapters or broadening the route allowlist.

Official references: [setup](https://vercel.com/docs/analytics/quickstart), [reports](https://vercel.com/docs/analytics/using-web-analytics), [custom events](https://vercel.com/docs/analytics/custom-events), [privacy filtering](https://vercel.com/docs/analytics/redacting-sensitive-data).

## Reproduce focused checks

```bash
node --test tests/public-analytics.test.mjs
```
