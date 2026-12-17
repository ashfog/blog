import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { readFileSync } from "node:fs";
import { productionSeo } from "./scripts/lib/production-seo.mjs";

const siteConfig = JSON.parse(
  readFileSync(new URL("./site.config.json", import.meta.url), "utf8")
);

const seo = productionSeo(siteConfig.site.url);

export default defineConfig({
  site: siteConfig.site.url,
  output: "static",
  trailingSlash: "always",
  integrations: [seo.integration, sitemap({ filter: seo.filter, serialize: seo.serialize })],
  redirects: {
    "/daily": "/articles/"
  },
  vite: {
    build: {
      cssMinify: true
    }
  }
});
