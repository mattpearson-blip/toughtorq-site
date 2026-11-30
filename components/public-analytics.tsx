"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";
import { usePathname } from "next/navigation";
import { canTrackPublicDocument, publicAnalyticsPath, publicAnalyticsUrl } from "@/lib/public-analytics";

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  // Recheck the live URL because the SDK remains loaded after client navigation.
  if (event.type !== "pageview" || !canTrackPublicDocument(window.location.href, document.referrer)) return null;
  const url = publicAnalyticsUrl(event.url);
  return url ? { ...event, url } : null;
}

export function PublicAnalytics({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const path = publicAnalyticsPath(pathname);
  if (!enabled || !path || typeof window === "undefined" ||
    !canTrackPublicDocument(window.location.href, document.referrer)) return null;

  // The Next adapter derives its route from query parameters. Explicit public
  // path/route values prevent those parameters becoming another data dimension.
  return <Analytics mode="production" debug={false} route={path} path={path} beforeSend={beforeSend} />;
}
