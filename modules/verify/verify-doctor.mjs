import { spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

const config = (
  await import(pathToFileURL(resolve(process.cwd(), "verify.config.mjs")).href)
).default

async function get(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    return { ok: true, status: response.status, text: await response.text() }
  } catch (error) {
    return { ok: false, reason: error.cause?.code ?? error.message }
  }
}

function psql(sql) {
  const { db } = config
  const result = spawnSync(
    "psql",
    ["-h", db.host, "-p", String(db.port), "-U", db.user, "-d", db.name, "-v", "ON_ERROR_STOP=1", "-q", "-t", "-A", "-c", sql],
    { env: { ...process.env, PGPASSWORD: db.password }, encoding: "utf8", timeout: 5000 }
  )
  if (result.error || result.status !== 0) {
    return { ok: false, reason: (result.error?.message ?? result.stderr ?? "").trim().split("\n")[0] }
  }
  return { ok: true, output: result.stdout.trim() }
}

const checks = []
const api = await get(config.apiUrl + config.apiProbePath)
checks.push({
  name: `API answers (${config.apiUrl}${config.apiProbePath})`,
  ok: api.ok && api.status < 500,
  detail: api.ok ? `HTTP ${api.status}` : api.reason,
  fix: "start the API and use the same port as apiUrl in verify.config.mjs",
})
const front = await get(config.baseUrl)
checks.push({
  name: `front end serves "${config.titleContains}" (${config.baseUrl})`,
  ok: front.ok && front.text.includes(config.titleContains),
  detail: front.ok ? "title found" : front.reason,
  fix: "npm run dev (from the front end folder)",
})
const proxy = await get(config.baseUrl + config.apiProbePath)
checks.push({
  name: "front end proxies the API",
  ok: proxy.ok && proxy.status < 500,
  detail: proxy.ok ? `HTTP ${proxy.status}` : proxy.reason,
  fix: "check the proxy target of the dev server and that the API is running",
})

if (config.db) {
  const version = spawnSync("psql", ["--version"], { encoding: "utf8" })
  checks.push({
    name: "psql is on PATH",
    ok: !version.error && version.status === 0,
    detail: version.error ? "psql not found" : version.stdout.trim(),
    fix: "install the PostgreSQL client (macOS: brew install libpq; Debian/Ubuntu: apt install postgresql-client; Windows: the PostgreSQL installer) and add it to PATH",
  })
  const select = psql("select 1")
  checks.push({
    name: `development database answers (${config.db.user}@${config.db.host}:${config.db.port}/${config.db.name})`,
    ok: select.ok && select.output === "1",
    detail: select.ok ? "select 1 -> 1" : select.reason,
    fix: "start PostgreSQL and check the db settings in verify.config.mjs",
  })
}

const dir = resolve(process.cwd(), config.featuresDocsDir)
if (existsSync(dir)) {
  const files = readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").map((f) => f.slice(0, -3))
  const index = existsSync(resolve(dir, "README.md")) ? readFileSync(resolve(dir, "README.md"), "utf8") : ""
  const ids = config.features.map((f) => f.id)
  const problems = [
    ...ids.filter((id) => !files.includes(id)).map((id) => `${id}.md missing`),
    ...files.filter((id) => !ids.includes(id)).map((id) => `${id}.md has no entry in verify.config.mjs`),
    ...ids.filter((id) => !index.includes(`](${id}.md)`)).map((id) => `${id} missing in features/README.md`),
  ]
  checks.push({
    name: "feature docs match verify.config.mjs",
    ok: problems.length === 0,
    detail: problems.length ? problems.join("; ") : `${ids.length} features`,
    fix: "keep verify.config.mjs, docs/verification/features/<id>.md and its README.md in step",
  })
} else {
  checks.push({ name: "feature docs match verify.config.mjs", ok: false, detail: `${dir} not found`, fix: "create docs/verification/features/" })
}

for (const check of checks) {
  console.log(`${check.ok ? "ok  " : "FAIL"} ${check.name}: ${check.detail}`)
  if (!check.ok) console.log(`     fix: ${check.fix}`)
}
const failed = checks.filter((c) => !c.ok).length
console.log(failed === 0 ? "doctor: all checks passed" : `doctor: ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
