import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const host = "127.0.0.1";
const port = Number(process.env.ADMIN_PREVIEW_PORT ?? 4174);
const files = new Map([
  ["/", ["./index.html", "text/html"]],
  ["/preview.css", ["./preview.css", "text/css"]],
  ["/preview.js", ["./preview.js", "text/javascript"]],
  ["/logo.png", ["../../public/pwa/bigpix-blue-logo.png", "image/png"]],
  ["/favicon.png", ["../../public/icons/bigpix-blue-favicon.png", "image/png"]],
]);

createServer(async (request, response) => {
  const file = files.get(request.url);
  if (request.headers.host !== `${host}:${port}` || request.method !== "GET" || !file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, {
      "Content-Type": file[1] + (file[1].startsWith("text/") ? "; charset=utf-8" : ""),
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      "X-Content-Type-Options": "nosniff",
    }).end(body);
  } catch {
    response.writeHead(500).end();
  }
}).listen(port, host, () => console.log(`Admin Premium BigPix: http://${host}:${port}`));
