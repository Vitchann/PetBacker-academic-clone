// Runs a private PostgreSQL cluster for this project using an installed PostgreSQL's
// binaries. It never touches the PostgreSQL service you may already have on port 5432.
// Data lives outside the project folder so cloud-sync tools do not lock its files.
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const PORT = process.env.LOCAL_DB_PORT ?? "55432";
const base = process.env.LOCAL_DB_DIR ?? join(process.env.LOCALAPPDATA ?? join(homedir(), ".local", "share"), "petbacker-prototype");
const dataDir = join(base, "pgdata");
const exe = process.platform === "win32" ? ".exe" : "";

function findBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const roots = ["C:/Program Files/PostgreSQL", "/usr/lib/postgresql"];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    const version = readdirSync(root).filter((v) => /^\d+$/.test(v)).sort((a, b) => b - a)[0];
    if (version) return join(root, version, "bin");
  }
  for (const dir of ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"]) {
    if (existsSync(join(dir, "initdb"))) return dir;
  }
  console.error("PostgreSQL binaries not found. Install PostgreSQL 14+ or set PG_BIN, or point DATABASE_URL at any PostgreSQL server.");
  process.exit(1);
}

const bin = findBin();
const tool = (name) => join(bin, name + exe);
const isRunning = () => spawnSync(tool("pg_ctl"), ["-D", dataDir, "status"]).status === 0;

function setEnv(values) {
  let text = existsSync(".env") ? readFileSync(".env", "utf8") : readFileSync(".env.example", "utf8");
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}="${value}"`;
    const re = new RegExp(`^#? ?${key}=.*$`, "m");
    text = re.test(text) ? text.replace(re, () => line) : `${text.trimEnd()}\n${line}\n`;
  }
  writeFileSync(".env", text);
}

function start() {
  if (!existsSync(join(dataDir, "PG_VERSION"))) {
    mkdirSync(base, { recursive: true });
    const password = randomBytes(18).toString("hex");
    const pwFile = join(base, "pw.tmp");
    writeFileSync(pwFile, password);
    try {
      execFileSync(tool("initdb"), ["-D", dataDir, "-U", "petbacker", "-E", "UTF8", "--locale=C", "-A", "scram-sha-256", `--pwfile=${pwFile}`], { stdio: "inherit" });
    } finally {
      rmSync(pwFile, { force: true });
    }
    const url = (db) => `postgresql://petbacker:${password}@localhost:${PORT}/${db}?schema=public`;
    setEnv({ DATABASE_URL: url("petbacker"), TEST_DATABASE_URL: url("petbacker_test") });
    if (!/^SESSION_SECRET=".{20,}"$/m.test(readFileSync(".env", "utf8"))) setEnv({ SESSION_SECRET: randomBytes(32).toString("base64url") });
    console.log("Wrote DATABASE_URL, TEST_DATABASE_URL and SESSION_SECRET to .env");
  }
  if (!isRunning()) {
    execFileSync(tool("pg_ctl"), ["-D", dataDir, "-l", join(base, "postgres.log"), "-w", "-o", `-p ${PORT} -c listen_addresses=localhost`, "start"], { stdio: "ignore" });
  }
  console.log(`PostgreSQL is running on localhost:${PORT} (data: ${dataDir})`);
}

const command = process.argv[2] ?? "start";
if (command === "start") start();
else if (command === "stop") {
  if (isRunning()) execFileSync(tool("pg_ctl"), ["-D", dataDir, "-m", "fast", "stop"], { stdio: "inherit" });
  else console.log("Not running.");
} else console.log(isRunning() ? "running" : "stopped");
