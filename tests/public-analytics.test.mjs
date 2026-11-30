import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isIP } from "node:net";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Execute the real TypeScript policy/route with synthetic SDK and relay adapters.
// No test can contact a network, send email, or write a lead.
function loadModule(path, imports = {}, globals = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const loadedModule = { exports: {} };
  runInNewContext(outputText, {
    module: loadedModule, exports: loadedModule.exports, URL, Headers, AbortSignal,
    process: { env: {} },
    console: { warn() {}, error() {} },
    require(id) {
      assert(Object.hasOwn(imports, id), `Unexpected module import: ${id}`);
      return imports[id];
    },
    fetch() { throw new Error("Network access is forbidden in analytics tests."); },
    ...globals,
  }, { filename: path });
  return loadedModule.exports;
}

const policy = loadModule("lib/public-analytics.ts");

function harness({ environment = "production", relayStatus = 200,
  relayResult = { ok: true, submissionId: "synthetic-submission" },
  relayFails = false, analyticsFails = false, schedulerFails = false } = {}) {
  const scheduled = [], events = [], relays = [], warnings = [];
  const analytics = loadModule("lib/submission-analytics.ts", {
    "node:net": { isIP },
    "next/server": { after(callback) {
      if (schedulerFails) throw new Error("Synthetic scheduling failure");
      scheduled.push(callback);
    } },
    "@vercel/analytics/server": { async track(name, properties, options) {
      events.push({ name, properties, headers: Object.fromEntries(options.headers) });
      if (analyticsFails) throw new Error("Synthetic analytics failure");
    } },
    "./public-analytics": policy,
  }, { process: { env: { VERCEL_ENV: environment } }, console: { warn(message) { warnings.push(message); } } });

  const route = loadModule("app/api/form-submit/route.ts", {
    "next/server": { NextResponse: class extends Response {
      static redirect(url, status) { return new Response(null, { status, headers: { location: String(url) } }); }
    } },
    "@/lib/submission-analytics": analytics,
  }, {
    process: { env: { JAM_TOUGHTORQ_FORM_RELAY_URL: "https://relay.invalid/capture", TOUGHTORQ_FORM_RELAY_SECRET: "synthetic-secret" } },
    async fetch(url, options) {
      assert.equal(url, "https://relay.invalid/capture");
      relays.push(JSON.parse(options.body));
      if (relayFails) throw new Error("Synthetic relay unavailable");
      return new Response(JSON.stringify(relayResult), { status: relayStatus });
    },
  });

  async function submit(fields = {}, url = "https://www.toughtorq.com/api/form-submit", headers = {}) {
    const data = new FormData();
    for (const [key, value] of Object.entries({ form_type: "quote_request", email: "buyer@example.invalid", name: "Synthetic Buyer", company: "Synthetic Company", message: "Synthetic inquiry", ...fields })) data.set(key, value);
    const request = new Request(url, { method: "POST", body: data, headers: {
      origin: new URL(url).origin,
      "user-agent": "Synthetic analytics test browser",
      "x-forwarded-for": "192.0.2.10, 192.0.2.11",
      cookie: "session=private-test-value",
      referer: "https://www.toughtorq.com/request-a-quote?email=private@example.invalid",
      ...headers,
    } });
    Object.defineProperty(request, "nextUrl", { value: new URL(url) });
    return route.POST(request);
  }
  return { submit, scheduled, events, relays, warnings, async flush() {
    for (const callback of scheduled) await callback();
  } };
}

test("public URL policy strips all query/hash data and excludes private, unknown and preview routes", () => {
  assert.equal(policy.publicAnalyticsUrl("https://www.toughtorq.com/request-a-quote?email=private%40example.invalid&token=secret#message"), "https://www.toughtorq.com/request-a-quote");
  assert.equal(policy.publicAnalyticsUrl("https://toughtorq.com/products/battery-torque-guns?model=test"), "https://toughtorq.com/products/battery-torque-guns");
  for (const path of ["/products/pumps-tensioners-rams", "/products/torque-wrenches-specialty-tooling"]) {
    assert.equal(policy.publicAnalyticsPath(path), path);
    assert.equal(policy.publicAnalyticsUrl(`https://toughtorq.com${path}?model=test`), `https://toughtorq.com${path}`);
  }
  for (const value of [
    "https://toughtorq.com/distributor-login", "https://toughtorq.com/admin",
    "https://toughtorq.com/portal/customer-name", "https://toughtorq.com/products/customer-name",
    "https://preview.vercel.app/products", "https://buyer:secret@toughtorq.com/",
    "https://toughtorq.com:8443/", "javascript:alert(1)", "not-a-url",
  ]) assert.equal(policy.publicAnalyticsUrl(value), null, value);
});

test("incoming referrer gate protects the SDK's independent referrer field across apex/www and other sites", () => {
  for (const referrer of ["", "https://www.google.com/", "https://toughtorq.com/products", "https://www.toughtorq.com/contact"]) {
    assert.equal(policy.canTrackPublicDocument("https://toughtorq.com/", referrer), true, referrer);
  }
  for (const referrer of [
    "https://search.example/search?q=private", "https://search.example/customer-name",
    "https://jamtorque.com/admin/customers/private", "https://www.toughtorq.com/distributor-login",
    "https://toughtorq.com/products?email=private", "https://toughtorq.com/#secret",
    "https://buyer:secret@referrer.example/", "invalid-referrer",
  ]) assert.equal(policy.canTrackPublicDocument("https://toughtorq.com/", referrer), false, referrer);
  assert.equal(policy.canTrackPublicDocument("https://toughtorq.com/admin", "https://www.google.com/"), false);
});

test("each accepted form schedules exactly its fixed event after durable capture, without customer properties or cookies", async () => {
  const expected = {
    quote_request: "quote_request_submitted",
    become_a_distributor: "distributor_application_submitted",
    find_a_distributor: "distributor_inquiry_submitted",
    contact: "contact_inquiry_submitted",
  };
  for (const [form_type, event] of Object.entries(expected)) {
    const h = harness();
    const response = await h.submit({ form_type });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "https://www.toughtorq.com/thank-you");
    assert.equal(h.relays.length, 1);
    assert.equal(h.scheduled.length, 1);
    assert.equal(h.events.length, 0, "tracking must not run before the response is sent");
    await h.flush();
    assert.equal(h.events.length, 1);
    assert.equal(h.events[0].name, event);
    assert.equal(h.events[0].properties, undefined);
    assert.deepEqual(h.events[0].headers, {
      referer: "https://www.toughtorq.com", "user-agent": "Synthetic analytics test browser", "x-forwarded-for": "192.0.2.10",
    });
    assert(!JSON.stringify(h.events).includes("private"));
    assert(!JSON.stringify(h.events).includes("Synthetic Buyer"));
    assert(!JSON.stringify(h.events).includes("synthetic-submission"));
  }
});

test("honeypot success redirects and validation failures never count as accepted inquiries", async () => {
  for (const fields of [{ _honey: "spam" }, { email: "invalid" }, { form_type: "unrecognized" }]) {
    const h = harness();
    const response = await h.submit(fields);
    assert.equal(response.status, fields._honey ? 303 : 400);
    assert.equal(h.relays.length, 0);
    assert.equal(h.scheduled.length, 0);
  }
  const h = harness();
  assert.equal((await h.submit({}, undefined, { origin: "https://other.invalid" })).status, 403);
  assert.equal(h.relays.length, 0);
  assert.equal(h.scheduled.length, 0);
});

test("relay errors, negative acknowledgements and missing capture IDs never emit conversions", async () => {
  for (const options of [
    { relayStatus: 500 }, { relayResult: { ok: false, submissionId: "synthetic" } },
    { relayResult: { ok: true } }, { relayFails: true },
  ]) {
    const h = harness(options);
    const response = await h.submit();
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "https://www.toughtorq.com/submission-error");
    assert.equal(h.scheduled.length, 0);
  }
});

test("analytics delivery and scheduling failures cannot change an accepted lead response", async () => {
  for (const options of [{ analyticsFails: true }, { schedulerFails: true }]) {
    const h = harness(options);
    const response = await h.submit();
    await h.flush();
    assert.equal(response.headers.get("location"), "https://www.toughtorq.com/thank-you");
    assert.equal(h.relays.length, 1);
    assert.equal(h.warnings.length, 1);
  }
});

test("preview/development and unsafe POST URLs retain capture without sending analytics", async () => {
  for (const environment of ["preview", "development", ""]) {
    const h = harness({ environment });
    assert.equal((await h.submit()).status, 303);
    assert.equal(h.relays.length, 1);
    assert.equal(h.scheduled.length, 0);
  }
  for (const url of [
    "https://www.toughtorq.com/api/form-submit?email=private@example.invalid",
    "https://preview.vercel.app/api/form-submit",
  ]) {
    const h = harness();
    assert.equal((await h.submit({}, url)).status, 303);
    assert.equal(h.relays.length, 1);
    assert.equal(h.scheduled.length, 0);
  }
  for (const url of [
    "https://toughtorq.com/api/form-submit#private",
    "https://buyer:secret@toughtorq.com/api/form-submit",
    "https://toughtorq.com/api/form-submit/private",
  ]) assert.equal(policy.safeSubmissionAnalyticsUrl(url), false, url);
});

test("untrusted IP text is not forwarded to analytics", async () => {
  const h = harness();
  await h.submit({}, undefined, { "x-forwarded-for": "private@example.invalid" });
  await h.flush();
  assert.equal(h.events[0].headers["x-forwarded-for"], undefined);
});

test("real client boundary sanitizes route/URL, blocks client conversions, and still guards emissions after SPA navigation", () => {
  const browser = { location: { href: "https://toughtorq.com/request-a-quote?email=private@example.invalid#secret" } };
  const document = { referrer: "https://www.google.com/" };
  let pathname = "/request-a-quote";
  const component = loadModule("components/public-analytics.tsx", {
    "react/jsx-runtime": { jsx(type, props) { return { type, props }; } },
    "@vercel/analytics/react": { Analytics() {} },
    "next/navigation": { usePathname() { return pathname; } },
    "@/lib/public-analytics": policy,
  }, { window: browser, document });
  const rendered = component.PublicAnalytics({ enabled: true });
  assert.equal(rendered.props.path, "/request-a-quote");
  assert.equal(rendered.props.route, "/request-a-quote");
  const event = { type: "pageview", url: browser.location.href };
  assert.equal(rendered.props.beforeSend(event).url, "https://toughtorq.com/request-a-quote");
  assert.equal(rendered.props.beforeSend({ type: "event", url: event.url }), null);
  assert.equal(component.PublicAnalytics({ enabled: false }), null);

  pathname = "/distributor-login";
  browser.location.href = "https://toughtorq.com/distributor-login";
  assert.equal(component.PublicAnalytics({ enabled: true }), null);
  assert.equal(rendered.props.beforeSend(event), null, "previously loaded SDK must not send after navigating into a private route");

  pathname = "/products";
  browser.location.href = "https://toughtorq.com/products";
  document.referrer = "https://search.example/search?q=private";
  assert.equal(component.PublicAnalytics({ enabled: true }), null);
  assert.equal(rendered.props.beforeSend(event), null);
});
