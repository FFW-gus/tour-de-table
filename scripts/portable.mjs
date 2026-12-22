// Version autonome de démonstration, isolée du stockage du site publié.
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";
const result = await build({
  configFile: false,
  base: "./",
  build: {
    write: false,
    assetsInlineLimit: 100000,
    rollupOptions: {
      input: "src/main.tsx",
      output: { inlineDynamicImports: true },
    },
  },
  plugins: [
    {
      name: "sans-pwa",
      resolveId(id) {
        if (id === "virtual:pwa-register") return "\\0sans-pwa";
      },
      load(id) {
        if (id === "\\0sans-pwa")
          return "export function registerSW(){return async()=>{}}";
      },
    },
  ],
});
const js = result.output.find((x) => x.type === "chunk").code;
const css = result.output.find((x) => x.fileName.endsWith(".css")).source;
const html = readFileSync("index.html", "utf8")
  .replace(/<link[^>]+>/g, "")
  .replace(
    /<script.*?<\/script>/s,
    () =>
      "<style>" +
      css +
      '</style><script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
writeFileSync("Tour-de-Table.html", html);
