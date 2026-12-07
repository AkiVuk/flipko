import type { APIRoute } from "astro";

/** robots.txt sa adresom sitemapa iz PUBLIC_SITE_URL (astro.config.mjs → site). Pravi se pri buildu. */
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL("/sitemap-index.xml", site).href;
  return new Response(["User-agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${sitemap}`, ""].join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
