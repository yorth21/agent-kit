import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"

const root = resolve(process.argv[2] ?? ".")
const SKIP = new Set(["node_modules", "dist", "bin", "obj", ".git", "verify-evidence", "test-results", "playwright-report", ".tanstack"])

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    const info = statSync(path)
    if (info.isDirectory()) walk(path, found)
    else found.push(path)
  }
  return found
}

const files = walk(root)
const find = (name) => files.filter((f) => f.endsWith(name))
const pkgs = find("package.json").filter((f) => {
  const p = JSON.parse(readFileSync(f, "utf8"))
  return { ...p.dependencies, ...p.devDependencies }.react !== undefined
})
const frontPkg = pkgs[0]
const front = frontPkg ? resolve(frontPkg, "..") : null
const csproj = find(".csproj")

const report = { root, front: front && relative(root, front), backend: csproj.map((f) => relative(root, f)) }

if (front) {
  const pkg = JSON.parse(readFileSync(frontPkg, "utf8"))
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  report.tools = {
    biome: deps["@biomejs/biome"] ?? null,
    vitest: deps.vitest ?? null,
    playwright: deps["@playwright/test"] ?? null,
    typescript: deps.typescript ?? null,
    vite: deps.vite ?? null,
    eslint: deps.eslint ?? null,
    prettier: deps.prettier ?? null,
    axios: deps.axios ?? null,
    zustand: deps.zustand ?? null,
    tanstackQuery: deps["@tanstack/react-query"] ?? null,
    shadcn: existsSync(join(front, "components.json")),
  }
  report.scripts = Object.keys(pkg.scripts ?? {})
  const src = files.filter(
    (f) =>
      f.startsWith(join(front, "src")) &&
      /\.(ts|tsx)$/.test(f) &&
      !/components[\\/]ui[\\/]|generated|routeTree\.gen/.test(f)
  )
  const count = (regex) => src.filter((f) => regex.test(readFileSync(f, "utf8"))).map((f) => relative(root, f))
  const effects = count(/\buse(Layout|Insertion)?Effect\(/)
  const comments = count(/^\s*\/\/|^\s*\/\*|\s\/\/ [A-Za-z]/m)
  const fetchers = count(/\bfetch\(/)
  const axiosFiles = count(/from ["']axios["']/)
  const zustandFiles = count(/from ["']zustand/)
  const testFiles = src.filter((f) => /\.test\.tsx?$/.test(f)).length
  const e2eFiles = files.filter((f) => /\.spec\.ts$/.test(f)).length
  report.debt = {
    filesWithEffects: effects.length,
    filesWithComments: comments.length,
    filesWithFetch: fetchers.length,
    filesWithAxios: axiosFiles.length,
    filesWithZustand: zustandFiles.length,
    unitTestFiles: testFiles,
    e2eSpecs: e2eFiles,
  }
}

report.agentFiles = ["AGENTS.md", "CLAUDE.md", "odd/tasks", "docs", ".gitattributes"].filter((p) => existsSync(join(root, p)) || (front && existsSync(join(front, p))))
const gitattributes = existsSync(join(root, ".gitattributes")) ? readFileSync(join(root, ".gitattributes"), "utf8") : ""
report.lineEndingsRule = /eol=lf/.test(gitattributes)
report.hasNpgsql = csproj.some((f) => /Npgsql/.test(readFileSync(f, "utf8")))
report.hasMinVer = csproj.some((f) => /MinVer/.test(readFileSync(f, "utf8")))
report.hasEfCore = csproj.some((f) => /EntityFrameworkCore/.test(readFileSync(f, "utf8")))
const pascalNames = files.filter((f) => /Migrations[\\/].*\.cs$/.test(f) && !/Designer|Snapshot/.test(f)).some((f) => /CreateTable\(\s*name:\s*"[A-Z]/.test(readFileSync(f, "utf8")))
report.databaseNamesInPascalCase = pascalNames
report.platform = process.platform

const modules = [
  ["core", true, "always"],
  ["front", Boolean(front), front ? "React front end found" : "no React front end"],
  ["e2e", Boolean(front), "needs the front module"],
  ["verify", Boolean(front), "needs the e2e module"],
  ["backend", report.hasEfCore && report.hasNpgsql, report.hasEfCore && report.hasNpgsql ? "EF Core and Npgsql found" : "needs EF Core and Npgsql"],
  ["release", csproj.length > 0, csproj.length ? ".NET project found" : "no .NET project"],
]
report.modules = modules.map(([name, applies, why]) => ({ name, applies, why }))

console.log(JSON.stringify(report, null, 2))
