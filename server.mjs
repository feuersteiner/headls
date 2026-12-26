import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { handle } from "./core.mjs";
export function open(file) {
  const sql = new DatabaseSync(file);
  sql.exec("PRAGMA busy_timeout=5000");
  sql.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  return {
    prepare(query) {
      const stmt = sql.prepare(query);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            run: () => ({ meta: stmt.run(...args) }),
          };
        },
      };
    },
    close: () => sql.close(),
  };
}
export function serve(file, port, hooks) {
  const db = open(file);
  const server = createServer(async (req, res) => {
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 64000) throw Error();
      }
      const r = await handle(
        new Request("http://localhost" + req.url, {
          method: req.method,
          headers: req.headers,
          body: req.method === "POST" ? body : undefined,
        }),
        db,
        hooks,
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
    } catch {
      res.writeHead(400);
      res.end();
    }
  });
  server.on("close", () => db.close());
  return server.listen(port, "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + server.address().port),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  serve(process.argv[2] || "lab.sqlite", Number(process.argv[3] || 3741));
