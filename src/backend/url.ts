export function appUrl(): string {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL && !process.env.APP_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
