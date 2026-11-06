const KEY = "drivemetric_android_distribution";
const ALLOWED = new Set(["android_play", "android_pilot"]);

export function captureAndroidDistribution() {
  if (typeof window === "undefined") return "";
  const incoming = new URLSearchParams(window.location.search).get("source");
  if (incoming && ALLOWED.has(incoming)) {
    sessionStorage.setItem(KEY, incoming);
  }
  return sessionStorage.getItem(KEY) || "";
}

export function getAndroidDistribution() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(KEY) || "";
}

export function isAndroidPlayDistribution() {
  return getAndroidDistribution() === "android_play";
}

export function isAndroidPilotDistribution() {
  return getAndroidDistribution() === "android_pilot";
}
