// Example Cloudflare Pages Function. It runs on Cloudflare's servers, not in the
// visitor's browser, and answers https://<your site>/api/hello with JSON.
// Add more files under functions/ to add more endpoints (functions/api/score.js -> /api/score).
export function onRequestGet({ request }) {
  return Response.json({
    message: "Hello from a Cloudflare Pages Function",
    time: new Date().toISOString(),
    country: request.cf?.country ?? null,
  });
}
