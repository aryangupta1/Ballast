import type { NextConfig } from "next";

/**
 * Identifies the deployment so the service worker can throw away the previous build's
 * cache. Vercel supplies the commit SHA automatically — there is nothing to configure.
 */
const buildId =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ?? `dev-${Date.now().toString(36)}`;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // same-origin framing stays allowed so the app can be previewed in a frame
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

/** Never cached, or a deploy cannot replace the worker or the install manifest. */
const alwaysRevalidate = [
  { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
];

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [...alwaysRevalidate, { key: "Service-Worker-Allowed", value: "/" }],
      },
      { source: "/manifest.webmanifest", headers: alwaysRevalidate },
    ];
  },
};

export default nextConfig;
