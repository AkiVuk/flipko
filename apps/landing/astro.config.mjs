// @ts-check
import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Promeni kad kupiš domen (koristi se za sitemap i OG tagove)
  site: process.env.PUBLIC_SITE_URL ?? "https://flipko.example",
  // Stranice su statične; samo /api/* rute rade na serveru (prerender = false u tim fajlovima)
  adapter: vercel(),
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
