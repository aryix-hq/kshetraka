declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  if (typeof window === "undefined") return;
  const dataLayer = (window.dataLayer = window.dataLayer || []);
  dataLayer.push({
    event: "page_view",
    page_path: pagePath,
    page_location: window.location.href,
    page_title: pageTitle ?? document.title
  });
}

/**
 * Initializes Google Consent Mode v2 (ad signals denied, aggregate analytics granted)
 * and boots Google Tag Manager (gtm.start) when VITE_GTM_ID is configured.
 */
export function initAnalyticsAndConsent(): void {
  const gtmId = import.meta.env.VITE_GTM_ID as string | undefined;
  if (!gtmId) return;

  const dataLayer = (window.dataLayer = window.dataLayer || []);
  function gtag(...args: unknown[]) {
    dataLayer.push(args);
  }
  window.gtag = gtag;

  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
    wait_for_update: 500
  });

  dataLayer.push({
    "gtm.start": Date.now(),
    event: "gtm.js"
  });

  if (document.getElementById("kshetraka-gtm")) return;
  const script = document.createElement("script");
  script.id = "kshetraka-gtm";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(script);
}
