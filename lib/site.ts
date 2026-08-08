/**
 * The canonical origin. Vercel supplies these automatically on every deployment, so
 * nothing has to be configured by hand — locally it falls back to the dev server.
 */
export const siteUrl = (() => {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (production) return `https://${production}`;
  const preview = process.env.VERCEL_URL;
  if (preview) return `https://${preview}`;
  return "http://localhost:3000";
})();

export const siteName = "Ballast";

export const siteDescription =
  "A load balancer for a life with three engines running. Training, studying and working compete for one body and one day — Ballast decides what today can hold, keeps a floor in every lane, and says plainly what you are not doing.";
