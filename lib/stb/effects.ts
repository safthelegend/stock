type Cleanup = () => void;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

export type UnitMode = "imperial" | "metric";

/** No page offers a units toggle any more, so everything shows lbs and °F. */
export function unitMode(): UnitMode {
  return "imperial";
}
/** Rewrites the text of every [data-lbs] / [data-degf] element under root
    from its raw value. Call it again after adding such elements. */
export function renderUnits(root: ParentNode = document): void {
  const metric = unitMode() === "metric";
  $$("[data-lbs]", root).forEach((el) => {
    const raw = parseFloat(el.getAttribute("data-lbs") || "");
    if (isNaN(raw)) return;
    el.textContent = metric
      ? (raw * 0.45359237).toFixed(1) + " kg"
      : raw.toLocaleString("en-US") + " lbs";
  });
  $$("[data-degf]", root).forEach((el) => {
    const raw = parseFloat(el.getAttribute("data-degf") || "");
    if (isNaN(raw)) return;
    el.textContent = metric ? (((raw - 32) * 5) / 9).toFixed(1) + "°C" : raw + "°F";
  });
}

/* ---------------- offline banner + service worker ---------------- */
export function initOffline(): Cleanup {
  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.textContent = "You’re offline. This is a saved copy.";
  document.body.appendChild(banner);
  const sync = () => banner.classList.toggle("on", navigator.onLine === false);
  addEventListener("online", sync);
  addEventListener("offline", sync);
  sync();
  registerServiceWorker();
  return () => {
    removeEventListener("online", sync);
    removeEventListener("offline", sync);
    banner.remove();
  };
}
let swRegistered = false;
/** Registers /sw.js (https or localhost only; never in `next dev`, where a
    caching worker would serve stale bundles). Once per page load. */
function registerServiceWorker(): void {
  if (swRegistered || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") return;
  if (
    location.protocol !== "https:" &&
    location.hostname !== "localhost" &&
    location.hostname !== "127.0.0.1"
  )
    return;
  swRegistered = true;
  navigator.serviceWorker
    .register("/sw.js", { scope: "/", updateViaCache: "none" })
    .catch(() => {});
}
