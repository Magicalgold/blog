import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { site } from "./src/config/site.mjs";

// Some old posts use a descriptive caption or a trailing colon as a fence language.
function normalizeFences() {
  function walk(node) {
    if (node.type === "code" && node.lang) {
      const lang = node.lang.replace(/:$/, "");
      node.lang = /^[a-z0-9+.#_-]+$/i.test(lang) ? lang : "text";
    }
    node.children?.forEach(walk);
  }
  return walk;
}

export default defineConfig({
  site: site.url,
  trailingSlash: "always",
  integrations: [
    mdx(),
    sitemap({
      filter: (url) => site.guestbookEnabled || new URL(url).pathname !== "/guestbook/",
    }),
  ],
  markdown: {
    syntaxHighlight: "prism",
    processor: unified({ remarkPlugins: [normalizeFences] }),
  },
  devToolbar: { enabled: false },
});
