import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseSocket = supabaseUrl.replace(/^http/, "ws");
/** Video calls: Jitsi as a Service (8x8 JaaS). Its script runs here; the call runs in its own frame. */
const jitsi = "https://8x8.vc";

/**
 * Where the browser may load things from. Anything else, such as a script injected
 * from another site, is blocked. Add a host here when a new service is added
 * The video call provider is allowed in script-src, frame-src and connect-src.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js and the theme boot script use inline scripts. Development also needs eval for fast refresh.
  `script-src 'self' 'unsafe-inline' ${jitsi}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Uploaded photos (Supabase Storage, older UploadThing files) and Google profile pictures.
  `img-src 'self' data: blob: ${supabaseUrl} https://*.ufs.sh https://utfs.io https://lh3.googleusercontent.com`,
  "font-src 'self' data:",
  // Supabase (API and realtime) and UploadThing uploads.
  `connect-src 'self' ${supabaseUrl} ${supabaseSocket} https://*.ingest.uploadthing.com https://*.uploadthing.com https://*.ufs.sh https://utfs.io ${jitsi}${isDev ? " ws: wss:" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  `frame-src ${jitsi}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["192.168.56.1"],
  poweredByHeader: false,
  // Uploaded photos are resized to the size they're shown at, instead of sent full size.
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...(supabaseUrl ? [{ protocol: "https" as const, hostname: new URL(supabaseUrl).hostname, pathname: "/storage/v1/object/public/**" }] : []),
      { protocol: "https", hostname: "*.ufs.sh" },
      { protocol: "https", hostname: "utfs.io" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  experimental: {
    // Pages you just visited open from memory for a short while instead of asking the server again.
    staleTimes: { dynamic: 60, static: 300 },
  },
  async redirects() {
    return [
      { source: "/skill-swap", destination: "/dashboard", permanent: false },
      { source: "/skill-swap/offers", destination: "/skills", permanent: false },
      { source: "/profile/complete", destination: "/account/profile", permanent: false },
      { source: "/protected", destination: "/dashboard", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Camera, microphone and screen sharing: this site, and the video call frame it embeds.
          { key: "Permissions-Policy", value: `camera=(self "${jitsi}"), microphone=(self "${jitsi}"), display-capture=(self "${jitsi}"), fullscreen=(self "${jitsi}"), autoplay=(self "${jitsi}"), geolocation=()` },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
