import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("out");
const port = Number(process.env.PORT || 3110);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".geojson": "application/geo+json",
  ".txt": "text/plain",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon",
};
async function fileExists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const target = resolve(root, "." + pathname);
  if (target !== root && !target.startsWith(root + sep)) {
    response.writeHead(403).end();
    return;
  }
  const candidates =
    pathname === "/"
      ? [resolve(root, "index.html")]
      : [target, target + ".html", resolve(target, "index.html")];
  let file;
  for (const candidate of candidates)
    if (await fileExists(candidate)) {
      file = candidate;
      break;
    }
  const status = file ? 200 : 404;
  file ||= resolve(root, "404.html");
  try {
    response.writeHead(status, {
      "Content-Type": types[extname(file).toLowerCase()] || "application/octet-stream",
    });
    response.end(await readFile(file));
  } catch {
    response.writeHead(503).end("Run npm run build first.");
  }
}).listen(port, "127.0.0.1", () => console.log(`Static preview: http://127.0.0.1:${port}`));
