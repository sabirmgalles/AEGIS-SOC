import EmbeddedPostgres from "embedded-postgres";
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import crypto from "node:crypto";

const URL_ = "http://127.0.0.1:3217";
const up = () => fetch(URL_ + "/login").then((r) => r.ok, () => false);
const open = () => {
  const edge = ["ProgramFiles(x86)", "ProgramFiles"].map((k) => `${process.env[k]}\\Microsoft\\Edge\\Application\\msedge.exe`).find(fs.existsSync);
  if (!edge) { spawn("cmd", ["/c", "start", "", URL_]); return null; }
  return spawn(edge, [`--app=${URL_}`, `--user-data-dir=${process.cwd()}\\.data\\edge`, "--start-maximized"]);
};

if (await up()) { open(); process.exit(0); }
fs.mkdirSync(".data", { recursive: true });
const keyFile = ".data/secret";
if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32).toString("hex"));
const secret = fs.readFileSync(keyFile, "utf8");
if (fs.existsSync("email-settings.txt"))
  for (const m of fs.readFileSync("email-settings.txt", "utf8").matchAll(/^(GMAIL_\w+)=(.*)$/gm)) process.env[m[1]] = m[2].trim();
Object.assign(process.env, {
  DATABASE_URL: "postgresql://sentinel:sentinel@localhost:54329/sentinel",
  AUTH_SECRET: secret, NEXTAUTH_URL: URL_, NEXT_TELEMETRY_DISABLED: "1",
});
const pg = new EmbeddedPostgres({ databaseDir: ".data/pg", user: "sentinel", password: "sentinel", port: 54329, persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C"] });
const fresh = !fs.existsSync(".data/pg/PG_VERSION");
if (fresh) { fs.rmSync(".data/pg", { recursive: true, force: true }); await pg.initialise(); }
await pg.start();
const run = (c, env = {}) => execSync(c, { stdio: "inherit", env: { ...process.env, ...env } });
let server, code = 0;
try {
  const BUILD = "9";
  if (!fs.existsSync(".data/ready") || fs.readFileSync(".data/ready", "utf8") !== BUILD) {
    await pg.createDatabase("sentinel").catch(() => {});
    run("npx prisma db push");
    run("npx tsx scripts/seed.ts", { NODE_ENV: "development" });
    run("npx next build");
    fs.writeFileSync(".data/ready", BUILD);
  }
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3217", "-H", "127.0.0.1"], { stdio: "inherit" });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 1000));
  const win = open();
  if (win) await new Promise((r) => win.on("exit", r));
  else await new Promise((r) => server.on("exit", r));
} catch (e) {
  console.error(e);
  code = 1;
} finally {
  server?.kill();
  await pg.stop();
}
process.exit(code);
