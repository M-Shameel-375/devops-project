/** A signed-in device, as the Security page lists it. */
export interface SignedInDevice {
  id: string;
  browser: string;
  os: string;
  mobile: boolean;
  ip: string | null;
  signedInAt: string;
  lastActiveAt: string | null;
  current: boolean;
}

/** A readable name for a device from its browser's user agent. */
export function describeUserAgent(agent: string | null) {
  const ua = agent ?? "";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : ua ? "A browser" : "Unknown browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X|Macintosh/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown system";
  return { browser, os, mobile: /Mobile|Android|iPhone|iPad/.test(ua) };
}
