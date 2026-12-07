// @ts-check
import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Glavna adresa sajta (sitemap, canonical, OG tagovi); PUBLIC_SITE_URL je menja (npr. na Vercel preview)
  site: process.env.PUBLIC_SITE_URL || "https://www.tryflipko.com",
  // Stranice su statične; samo /api/* rute rade na serveru (prerender = false u tim fajlovima)
  adapter: vercel(),
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
