declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

/**
 * Initializes Google Consent Mode v2 (denied by default per DPDP 2023)
 * and loads Google Tag Manager when VITE_GTM_ID is configured.
 */
export function initAnalyticsAndConsent(): void {
  const gtmId = import.meta.env.VITE_GTM_ID as string | undefined;
  if (!gtmId) return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "consent_default",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied"
  });

  if (document.getElementById("kshetraka-gtm")) return;
  const script = document.createElement("script");
  script.id = "kshetraka-gtm";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(script);
}
