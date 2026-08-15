import http from "node:http";
import { Pool } from "pg";

const port = Number(process.env.API_PORT || 8787);
const host = process.env.API_HOST || "127.0.0.1";
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql:///sentinel?host=/var/run/postgresql",
});

const defaults = {
  cameraUrl: "",
  mode: "reloj",
  accent: "#1688ff",
  showSeconds: true,
  use24Hour: true,
  timeZone: "America/Bogota",
  dateFormat: "long",
  photoProvider: "immich",
  photoUrl: "",
  immichUrl: "",
  immichApiKey: "",
  immichAlbumId: "",
  googleAlbumId: "",
  photoDuration: 10,
  photoOpacity: 0.82,
  photoTransition: "fade",
  photoEffect: "natural",
  overlayOpacity: 1,
};

await pool.query(`
  create table if not exists standby_settings (
    id smallint primary key default 1 check (id = 1),
    settings jsonb not null,
    updated_at timestamptz not null default now()
  )
`);
await pool.query("insert into standby_settings (id, settings) values (1, $1) on conflict (id) do nothing", [defaults]);

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname !== "/api/settings") return json(res, 404, { error: "Not found" });

  try {
    if (req.method === "GET") {
      const result = await pool.query("select settings from standby_settings where id = 1");
      return json(res, 200, { ...defaults, ...result.rows[0].settings });
    }
    if (req.method === "PUT") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const incoming = JSON.parse(raw || "{}");
      const settings = { ...defaults, ...incoming };
      await pool.query("update standby_settings set settings = $1, updated_at = now() where id = 1", [settings]);
      return json(res, 200, settings);
    }
    res.setHeader("allow", "GET, PUT");
    return json(res, 405, { error: "Method not allowed" });
  } catch (error) {
    console.error(error);
    return json(res, 500, { error: "Settings service unavailable" });
  }
});

server.listen(port, host, () => console.log(`Settings API listening on http://${host}:${port}`));
