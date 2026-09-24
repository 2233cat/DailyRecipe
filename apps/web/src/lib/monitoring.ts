type MonitoringPayload = {
  type: "event" | "exception" | "breadcrumb";
  name: string;
  timestamp: string;
  properties?: Record<string, unknown>;
};

const breadcrumbs: MonitoringPayload[] = [];
const maxBreadcrumbs = 30;

function monitoringEndpoint() {
  return import.meta.env.VITE_MONITORING_ENDPOINT?.trim() || null;
}

function send(payload: MonitoringPayload) {
  const endpoint = monitoringEndpoint();
  if (!endpoint) return;
  void fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      appVersion: import.meta.env.VITE_APP_VERSION ?? "dev",
      url: typeof window === "undefined" ? null : window.location.href,
      breadcrumbs,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

export function addBreadcrumb(name: string, properties?: Record<string, unknown>) {
  breadcrumbs.push({ type: "breadcrumb", name, properties, timestamp: new Date().toISOString() });
  if (breadcrumbs.length > maxBreadcrumbs) breadcrumbs.shift();
}

export function trackEvent(name: string, properties?: Record<string, unknown>) {
  addBreadcrumb(name, properties);
  send({ type: "event", name, properties, timestamp: new Date().toISOString() });
}

export function captureException(error: unknown, context?: Record<string, unknown>) {
  const normalized =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { message: String(error) };
  send({
    type: "exception",
    name: normalized.name ?? "Error",
    properties: { ...context, error: normalized },
    timestamp: new Date().toISOString(),
  });
  if (import.meta.env.DEV) console.error(error);
}

export function installGlobalMonitoring() {
  if (typeof window === "undefined") return;
  window.addEventListener("error", (event) => captureException(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => captureException(event.reason));
}
