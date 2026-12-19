import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { resolve, extname } from "node:path";

const root = resolve("out");
const routes = [
  "index",
  "fridges",
  "tracking",
  "why",
  "log",
  "team",
  "partners",
  "machine-learning",
  "work-with-us",
  "getting-started",
  "privacy",
  "roles",
  "members",
  "admin",
  "404",
];
for (const route of routes)
  assert.ok((await stat(resolve(root, route + ".html"))).isFile(), `Missing route: ${route}`);
assert.equal((await readFile(resolve(root, "CNAME"), "utf8")).trim(), "stocktheblock.com");
await stat(resolve(root, ".nojekyll"));
const missing = new Set();
for (const name of await readdir(root)) {
  if (extname(name) !== ".html") continue;
  const html = await readFile(resolve(root, name), "utf8");
  for (const match of html.matchAll(/(?:src|href)="(\/[^"#?]*)/g)) {
    const path = decodeURIComponent(match[1]);
    if (path.startsWith("//") || path === "/") continue;
    let found = false;
    for (const suffix of ["", ".html", "/index.html"]) {
      try {
        await stat(resolve(root, "." + path + suffix));
        found = true;
        break;
      } catch {}
    }
    if (!found) missing.add(path);
  }
  assert.ok(
    !/src="[^\"]*assets\/(site|mainpage|portal|admin|members)\.js/.test(html),
    `Legacy script in ${name}`,
  );
}
assert.deepEqual([...missing], [], "Export contains missing local links/assets");
console.log(
  `Verified ${routes.length} GitHub Pages routes, domain files, and local HTML links/assets.`,
);
