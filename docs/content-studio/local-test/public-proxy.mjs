// Stands in for R2's public bucket URL during local tests: anonymous GET/HEAD of the
// public bucket only, signed on to the S3 emulator, Range requests passed through.
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { AwsClient } from "../../../node_modules/aws4fetch/dist/aws4fetch.esm.mjs";

const s3 = new AwsClient({ accessKeyId: "localkey", secretAccessKey: "localsecret", service: "s3", region: "auto" });
createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method) || !req.url.startsWith("/zorx-public/")) return res.writeHead(403).end();
  const headers = {};
  if (req.headers.range) headers.range = req.headers.range;
  const r = await s3.fetch(`http://127.0.0.1:9100${req.url}`, { method: req.method, headers });
  const out = { "access-control-allow-origin": "*", "accept-ranges": "bytes" };
  for (const h of ["content-type", "content-length", "content-range", "etag", "last-modified", "cache-control"]) if (r.headers.get(h)) out[h] = r.headers.get(h);
  res.writeHead(r.status, out);
  if (req.method === "HEAD" || !r.body) return res.end();
  Readable.fromWeb(r.body).pipe(res);
}).listen(9101, "127.0.0.1", () => console.log("public proxy on 9101"));
