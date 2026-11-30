/** Only known public pages may be reported; unknown and future private routes stay excluded. */
const PUBLIC_PATHS = new Set([
  "/",
  "/brand-story",
  "/platform",
  "/products",
  "/products/battery-torque-guns",
  "/products/bearing-heaters",
  "/products/bolt-tensioners",
  "/products/flange-tools",
  "/products/hydraulic-cylinders-rams",
  "/products/hydraulic-fittings-couplers",
  "/products/hydraulic-hoses",
  "/products/hydraulic-nuts",
  "/products/hydraulic-pumps",
  "/products/hydraulic-torque-wrenches",
  "/products/manual-digital-torque-wrenches",
  "/products/pneumatic-torque-guns",
  "/products/pullers-nut-splitters",
  "/products/pumps-tensioners-rams",
  "/products/reaction-washers",
  "/products/sockets-reaction-arms",
  "/products/torque-multipliers",
  "/products/torque-wrenches-specialty-tooling",
  "/distributors",
  "/find-a-distributor",
  "/become-a-distributor",
  "/request-a-quote",
  "/contact",
  "/thank-you",
  "/submission-error",
]);

const PUBLIC_HOSTS = new Set(["toughtorq.com", "www.toughtorq.com"]);

export function publicAnalyticsPath(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  return PUBLIC_PATHS.has(path) ? path : null;
}

/** Query strings and fragments are never analytics dimensions. */
export function publicAnalyticsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const path = publicAnalyticsPath(url.pathname);
    if (url.protocol !== "https:" || !PUBLIC_HOSTS.has(url.hostname) ||
      url.port || url.username || url.password || !path) return null;
    return `${url.origin}${path}`;
  } catch {
    return null;
  }
}

/**
 * The SDK reads document.referrer independently of beforeSend. It cannot be
 * rewritten by that hook, so risky incoming referrals must suppress tracking.
 */
export function safeAnalyticsReferrer(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username ||
      url.password || url.search || url.hash) return false;
    if (PUBLIC_HOSTS.has(url.hostname)) {
      return !url.port && publicAnalyticsPath(url.pathname) !== null;
    }
    // External origin-only referrals retain the source without disclosing paths.
    return url.pathname === "/";
  } catch {
    return false;
  }
}

export function canTrackPublicDocument(url: string, referrer: string): boolean {
  return publicAnalyticsUrl(url) !== null && safeAnalyticsReferrer(referrer);
}

export function safeSubmissionAnalyticsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && PUBLIC_HOSTS.has(url.hostname) &&
      !url.port && !url.username && !url.password && !url.search && !url.hash &&
      url.pathname === "/api/form-submit";
  } catch {
    return false;
  }
}

const SUBMISSION_EVENTS = {
  quote_request: "quote_request_submitted",
  become_a_distributor: "distributor_application_submitted",
  find_a_distributor: "distributor_inquiry_submitted",
  contact: "contact_inquiry_submitted",
} as const;

export function submissionAnalyticsEvent(formType: string): string | null {
  return Object.hasOwn(SUBMISSION_EVENTS, formType)
    ? SUBMISSION_EVENTS[formType as keyof typeof SUBMISSION_EVENTS]
    : null;
}
