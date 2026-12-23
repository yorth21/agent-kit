import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join, resolve } from "node:path"

const root = resolve(process.argv[2] ?? ".")
const only = process.argv[3]
const SKIP = new Set(["node_modules", ".git", "dist", "bin", "obj"])

function isReact(dir) {
  const file = join(dir, "package.json")
  return existsSync(file) && /"react"/.test(readFileSync(file, "utf8"))
}

function findFront(dir, depth = 0) {
  if (isReact(dir)) return dir
  if (depth > 3) return null
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || SKIP.has(entry.name)) continue
    const found = findFront(join(dir, entry.name), depth + 1)
    if (found) return found
  }
  return null
}

function anyFile(dir, regex, depth = 0) {
  if (depth > 6) return false
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    if (entry.isDirectory() ? anyFile(join(dir, entry.name), regex, depth + 1) : regex.test(entry.name)) return true
  }
  return false
}

const front = findFront(root)
const frontDir = front ?? root
const has = (...parts) => existsSync(join(root, ...parts))
const hasFront = (...parts) => front !== null && existsSync(join(front, ...parts))
const read = (...parts) => (existsSync(join(frontDir, ...parts)) ? readFileSync(join(frontDir, ...parts), "utf8") : "")
const biome = read("biome.json")
const playwright = read("playwright.config.ts")
const pkg = read("package.json")

const modules = {
  core: [
    ["AGENTS.md at the repository root", has("AGENTS.md")],
    ["feature template odd/tasks/_template.md", has("odd", "tasks", "_template.md")],
    ["docs/workflow.md", has("docs", "workflow.md")],
  ],
  front: [
    ["biome.json lists both plugins", /no-use-effect\.grit/.test(biome) && /no-comments\.js/.test(biome)],
    ["plugin files exist", hasFront("biome-plugins", "no-use-effect.grit") && hasFront("biome-plugins", "no-comments.js")],
    ["npm script ci", /"ci"\s*:/.test(pkg)],
    ["vitest config", hasFront("vitest.config.ts")],
    ["docs/frontend-conventions.md", has("docs", "frontend-conventions.md")],
  ],
  e2e: [
    ["playwright.config.ts with two viewports", /1280/.test(playwright) && /1440/.test(playwright)],
    ["e2e/support/geometry.ts", hasFront("e2e", "support", "geometry.ts")],
    ["npm script e2e", /"e2e"\s*:/.test(pkg)],
  ],
  verify: [
    ["verify.config.mjs", hasFront("verify.config.mjs")],
    ["scripts verify.mjs and verify-doctor.mjs", hasFront("scripts", "verify.mjs") && hasFront("scripts", "verify-doctor.mjs")],
    ["npm scripts verify and verify:doctor", /"verify"\s*:/.test(pkg) && /"verify:doctor"\s*:/.test(pkg)],
    ["docs/verification/README.md", has("docs", "verification", "README.md")],
  ],
  backend: [
    ["SnakeCaseNamingConvention.cs", anyFile(root, /^SnakeCaseNamingConvention\.cs$/)],
    ["DatabaseNamingTests.cs", anyFile(root, /^DatabaseNamingTests\.cs$/)],
    ["docs/api-conventions.md", has("docs", "api-conventions.md")],
  ],
  release: [
    ["publish script", has("scripts", "publish.sh") || has("scripts", "publish.ps1")],
    ["CHANGELOG.md", has("CHANGELOG.md")],
    ["docs/versioning.md", has("docs", "versioning.md")],
  ],
}

let failed = 0
for (const [name, checks] of Object.entries(modules)) {
  if (only && only !== name) continue
  console.log(`\n${name}`)
  for (const [label, ok] of checks) {
    console.log(`  ${ok ? "ok  " : "FAIL"} ${label}`)
    if (!ok) failed += 1
  }
}
console.log(
  failed === 0
    ? "\ncheck: structure is in place. Now run the commands listed under 'Done when' in the module."
    : `\ncheck: ${failed} missing`
)
process.exit(failed === 0 ? 0 : 1)
