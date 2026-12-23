import { mkdirSync, writeFileSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { chromium } from "@playwright/test"

const config = (
  await import(pathToFileURL(resolve(process.cwd(), "verify.config.mjs")).href)
).default

const WAIT_MS = 15_000
const USAGE = `Usage: npm run verify -- [options]
  --list                 print the features and exit
  --feature <id|a,b|all> features to drive
  --role <name>          account to sign in with (default: first account)
  --viewport <name|both> (default both)
  --viewport-only        screenshot the viewport, not the whole page
  --out <dir>            evidence directory (default verify-evidence/<timestamp>)
Exit code: 0 all checks passed, 1 a check failed, 2 usage error or the app is not running`

function fail(message) {
  console.error(message)
  console.error(USAGE)
  process.exit(2)
}

const { values } = (() => {
  try {
    return parseArgs({
      options: {
        list: { type: "boolean" },
        feature: { type: "string" },
        role: { type: "string" },
        viewport: { type: "string", default: "both" },
        "viewport-only": { type: "boolean" },
        out: { type: "string" },
      },
      strict: true,
    })
  } catch (error) {
    return fail(error.message)
  }
})()

const roles = Object.keys(config.accounts)
const role = values.role ?? roles[0]
const ids = config.features.map((feature) => feature.id)

if (values.list) {
  for (const feature of config.features) {
    console.log(`${feature.id}  ${feature.route}  ${feature.landmark.role} "${feature.landmark.name}"`)
  }
  process.exit(0)
}
if (values.feature === undefined) fail("Missing --feature <id|all> (or --list).")
if (!roles.includes(role)) fail(`Unknown role "${role}". Use ${roles.join(" or ")}.`)

const requested = values.feature === "all" ? ids : values.feature.split(",").filter(Boolean)
const unknown = requested.filter((id) => !ids.includes(id))
if (unknown.length > 0) fail(`Unknown feature "${unknown.join(",")}". Known: ${ids.join(", ")}.`)

const viewportNames = values.viewport === "both" ? Object.keys(config.viewports) : [values.viewport]
for (const name of viewportNames) {
  if (!(name in config.viewports)) fail(`Unknown viewport "${name}".`)
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-")
const outDir = values.out ? resolve(values.out) : resolve("verify-evidence", stamp)

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    return { ok: true, status: response.status, text: await response.text() }
  } catch (error) {
    return { ok: false, reason: error.cause?.code ?? error.message }
  }
}

const api = await reachable(config.apiUrl + config.apiProbePath)
const front = await reachable(config.baseUrl)
if (!api.ok) fail(`The API does not answer on ${config.apiUrl}${config.apiProbePath} (${api.reason}).`)
if (!front.ok || !front.text.includes(config.titleContains)) {
  fail(`${config.baseUrl} is not serving "${config.titleContains}". Start the front end, or report what answers there.`)
}

const locate = (page, landmark) =>
  page.getByRole(landmark.role, { name: landmark.name, exact: landmark.exact === true })

async function visible(locator) {
  try {
    await locator.first().waitFor({ state: "visible", timeout: WAIT_MS })
    return null
  } catch {
    return `not visible within ${WAIT_MS / 1000}s`
  }
}

const summarize = (list) => {
  const shown = list.slice(0, 3).join("; ")
  return list.length > 3 ? `${shown}; +${list.length - 3} more` : shown
}

function findClipped(page) {
  return page.evaluate(() => {
    const root = document.querySelector("main") ?? document.body
    const clipping = new Set(["auto", "scroll", "hidden"])
    const found = []
    for (const element of root.querySelectorAll("*")) {
      const rect = element.getBoundingClientRect()
      if (rect.width <= 1 || rect.height <= 1) continue
      if (!clipping.has(getComputedStyle(element).overflowX)) continue
      if (element.scrollWidth <= element.clientWidth + 1) continue
      const text = (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30)
      found.push(`<${element.tagName.toLowerCase()}> "${text}" content ${element.scrollWidth}px in ${element.clientWidth}px`)
    }
    return found
  })
}

async function signIn(context) {
  const account = config.accounts[role]
  const page = await context.newPage()
  try {
    await page.goto(config.login.path)
    await page.getByLabel(config.login.emailLabel).fill(account.email)
    await page.getByLabel(config.login.passwordLabel, { exact: true }).fill(account.password ?? "")
    await page.getByRole("button", { name: config.login.submitName }).click()
    await page.waitForURL((url) => url.pathname !== config.login.path, { timeout: WAIT_MS })
  } finally {
    await page.close()
  }
}

async function drive(context, feature, viewportName) {
  const anonymous = feature.anonymous === true
  const access = anonymous ? "page" : (feature.access?.[role] ?? "page")
  const redirectTo = access.startsWith("redirect:") ? access.slice(9) : null
  const target = redirectTo ? (config.features.find((f) => f.route === redirectTo) ?? feature) : feature
  const checks = []
  const record = (name, pass, detail) => checks.push({ name, pass, detail })
  const problems = { console: [], network: [] }
  const page = await context.newPage()
  const probe = (url) => config.sessionProbePath && new URL(url).pathname === config.sessionProbePath
  page.on("console", (m) => {
    if (m.type() !== "error") return
    const url = m.location().url
    if (anonymous && url && probe(url)) return
    problems.console.push(m.text())
  })
  page.on("pageerror", (e) => problems.console.push(e.message))
  page.on("response", (r) => {
    if (r.status() >= 400 && !(anonymous && r.status() === 401 && probe(r.url()))) {
      problems.network.push(`${r.request().method()} ${new URL(r.url()).pathname} -> ${r.status()}`)
    }
  })
  const file = join(outDir, "screenshots", `${feature.id}-${anonymous ? "anonymous" : role}-${viewportName}.png`)
  try {
    await page.goto(feature.route, { waitUntil: "domcontentloaded" })
    if (redirectTo && config.accessDeniedText) {
      const failure = await visible(page.getByText(config.accessDeniedText))
      record("toast", failure === null, `"${config.accessDeniedText}" ${failure ?? "shown"}`)
    }
    const first = await visible(locate(page, target.landmark))
    record("landmark", first === null, `${target.landmark.role} "${target.landmark.name}" ${first ?? "visible"}`)
    if (target.second) {
      const second = await visible(locate(page, target.second))
      record("landmark 2", second === null, `${target.second.role} "${target.second.name}" ${second ?? "visible"}`)
    }
    const path = new URL(page.url()).pathname
    const expected = redirectTo ?? feature.route
    record("access", path === expected, `path ${path}, expected ${expected}`)
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {})
    record("console", problems.console.length === 0, problems.console.length ? summarize(problems.console) : "no console errors")
    record("network", problems.network.length === 0, problems.network.length ? summarize(problems.network) : "no failed requests")
    const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }))
    record("overflow", widths.scroll <= widths.inner, `scrollWidth ${widths.scroll} <= innerWidth ${widths.inner}`)
    const clipped = await findClipped(page)
    record("clipping", clipped.length === 0, clipped.length ? summarize(clipped) : "no clipped content inside main")
  } catch (error) {
    record("run", false, String(error.message).split("\n")[0])
  }
  try {
    mkdirSync(join(outDir, "screenshots"), { recursive: true })
    await page.screenshot({ path: file, fullPage: values["viewport-only"] !== true })
  } catch (error) {
    record("screenshot", false, String(error.message).split("\n")[0])
  }
  await page.close()
  return {
    feature: feature.id,
    role: anonymous ? "anonymous" : role,
    viewport: viewportName,
    pass: checks.every((c) => c.pass),
    checks,
    screenshot: relative(outDir, file).replaceAll("\\", "/"),
  }
}

let browser
try {
  browser = await chromium.launch(config.browserChannel ? { channel: config.browserChannel } : {})
} catch (error) {
  fail(`The browser did not start (${String(error.message).split("\n")[0]}). Run: npx playwright install chromium`)
}
const results = []
try {
  for (const viewportName of viewportNames) {
    const context = await browser.newContext({
      baseURL: config.baseUrl,
      viewport: config.viewports[viewportName],
    })
    const anonymousContext = await browser.newContext({
      baseURL: config.baseUrl,
      viewport: config.viewports[viewportName],
    })
    const needsLogin = config.features.some((f) => requested.includes(f.id) && !f.anonymous)
    if (needsLogin) {
      try {
        await signIn(context)
      } catch (error) {
        await browser.close()
        fail(`Could not sign in as "${role}" (${String(error.message).split("\n")[0]}). Check accounts in verify.config.mjs and the password variable.`)
      }
    }
    for (const feature of config.features.filter((f) => requested.includes(f.id))) {
      const result = await drive(feature.anonymous ? anonymousContext : context, feature, viewportName)
      results.push(result)
      console.log(`${result.pass ? "PASS" : "FAIL"} ${result.feature} ${result.viewport} ${result.role}`)
      for (const check of result.checks.filter((c) => !c.pass)) console.log(`     ${check.name}: ${check.detail}`)
    }
    await anonymousContext.close()
    await context.close()
  }
} finally {
  await browser.close()
}

const pass = results.every((r) => r.pass)
const finalDir = pass || values.out ? outDir : `${outDir}-FAILED`
const lines = [
  `# ${pass ? "PASS" : "FAIL"} Verification report`,
  "",
  `- Generated: ${new Date().toISOString()}`,
  `- App: ${config.baseUrl}`,
  `- Role: ${role}`,
  "",
  "| Feature | Viewport | Result | Checks | Screenshot |",
  "| --- | --- | --- | --- | --- |",
  ...results.map((r) => `| ${r.feature} | ${r.viewport} | ${r.pass ? "PASS" : "FAIL"} | ${r.checks.map((c) => `${c.name} ${c.pass ? "pass" : "FAIL"}`).join(", ")} | ${r.screenshot} |`),
]
mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, "report.md"), `${lines.join("\n")}\n`)
writeFileSync(join(outDir, "report.json"), JSON.stringify({ pass, role, results }, null, 2))
if (finalDir !== outDir) {
  const { renameSync } = await import("node:fs")
  renameSync(outDir, finalDir)
}
console.log(`${pass ? "PASS" : "FAIL"}: ${results.filter((r) => r.pass).length} of ${results.length}. Evidence: ${finalDir}`)
process.exit(pass ? 0 : 1)
