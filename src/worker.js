// Server code for the site. Cloudflare serves the built Jekyll pages in _site/
// as static assets; requests under /api/ run here instead, on Cloudflare's servers.
// Add a route below to add an endpoint.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/hello") {
      return Response.json({
        message: "Hello from the site's Cloudflare Worker",
        time: new Date().toISOString(),
        country: request.cf?.country ?? null,
      });
    }

    // Anything else falls through to the static site (and its 404 page).
    return env.ASSETS.fetch(request);
  },
};
