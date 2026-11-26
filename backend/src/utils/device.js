// =====================================================================
// utils/device.js  -  turns the browser's User-Agent text into a short
// label such as "Chrome on Windows" for the Login History table.
// (Same logic the old React auth.js used, now done on the server.)
// =====================================================================
export function describeDevice(ua = "") {
  const browser = /Edg\//.test(ua) ? "Edge"
    : /OPR\//.test(ua) ? "Opera"
    : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\//.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari"
    : "Browser";

  const os = /Windows/.test(ua) ? "Windows"
    : /Android/.test(ua) ? "Android"
    : /iPhone|iPad/.test(ua) ? "iOS"
    : /Mac OS/.test(ua) ? "macOS"
    : /Linux/.test(ua) ? "Linux"
    : "Unknown";

  return `${browser} on ${os}`;
}
