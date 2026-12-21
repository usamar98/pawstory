import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";

// Build the standalone reader once. Only the private order handler supplies a story.
const { outputFiles } = await build({
  entryPoints: ["components/offline/book.tsx"], outfile: "out/reader.js", write: false,
  bundle: true, minify: true, target: "es2022", format: "iife", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
});
const packages = ["react", "react-dom", "scheduler", "lucide-react", "@fontsource/instrument-serif", "@fontsource/dm-sans"];
const licenses = await Promise.all(packages.map(async name =>
  name + "\n" + await readFile(`node_modules/${name}/LICENSE`, "utf8")));
const js = outputFiles.find(file => file.path.endsWith(".js")).text;
const css = outputFiles.find(file => file.path.endsWith(".css")).text +
  "/*\n" + licenses.join("\n").replaceAll("\r\n", "\n").replaceAll("*/", "* /") + "\n*/";
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error("Unsafe inline reader bundle");
const hash = value => "'sha256-" + createHash("sha256").update(value).digest("base64") + "'";
const policy = `default-src 'none'; img-src data:; font-src data:; style-src ${hash(css)}; script-src ${hash(js)}; base-uri 'none'; form-action 'none'`;
await mkdir("out", { recursive: true });
await writeFile("out/reader.json", JSON.stringify({ policy, css, js }));
