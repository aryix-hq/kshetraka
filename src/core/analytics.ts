declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Initializes Google Consent Mode v2 (denied by default per DPDP 2023)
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
    analytics_storage: "denied",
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
