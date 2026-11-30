import { isIP } from "node:net";
import { after } from "next/server";
import { track } from "@vercel/analytics/server";
import { safeSubmissionAnalyticsUrl, submissionAnalyticsEvent } from "./public-analytics";

/** Call only after the form relay confirms durable capture. */
export function recordAcceptedSubmission(request: Request, formType: string): void {
  const event = submissionAnalyticsEvent(formType);
  if (process.env.VERCEL_ENV !== "production" || !event ||
    !safeSubmissionAnalyticsUrl(request.url)) return;

  // Supply only the SDK's visitor context, never cookies, form fields, or the
  // original Referer. The server SDK otherwise uses all request-context headers.
  const headers = new Headers();
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers.set("user-agent", userAgent.slice(0, 512));
  const clientIp = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
  if (clientIp && isIP(clientIp)) headers.set("x-forwarded-for", clientIp);
  headers.set("referer", new URL(request.url).origin);

  // Analytics can never turn a durably accepted lead into an error response.
  try {
    after(async () => {
      try {
        await track(event, undefined, { headers });
      } catch {
        console.warn("ToughTorq inquiry analytics could not be delivered.");
      }
    });
  } catch {
    console.warn("ToughTorq inquiry analytics could not be scheduled.");
  }
}
