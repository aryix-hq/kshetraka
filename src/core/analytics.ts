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
