import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, posix, relative } from "node:path"

export const defaultRegistry = "https://tonycastanheira.github.io/effect-ui-components/r/{name}.json"

const cssCandidates = ["src/app.css", "app.css", "src/index.css", "src/styles.css", "styles/app.css", "index.css"]

const toPosix = (filePath) => filePath.replaceAll("\\", "/")

/**
 * Picks the project's existing stylesheet if one is found, or a sensible default.
 *
 * @param {string} dir
 * @returns {string}
 */
export const detectCssPath = (dir) => {
  const existing = cssCandidates.find((candidate) => existsSync(join(dir, candidate)))
  if (existing !== undefined) return existing
  return existsSync(join(dir, "src")) ? "src/app.css" : "app.css"
}

/**
 * Parses CLI flags for `effect-ui-components init`.
 *
 * @param {ReadonlyArray<string>} argv
 */
export const parseArgs = (argv) => {
  const options = {
    command: /** @type {string | undefined} */ (undefined),
    theme: /** @type {"base" | "effect"} */ ("base"),
    css: /** @type {string | undefined} */ (undefined),
    themesCss: /** @type {string | undefined} */ (undefined),
    dir: /** @type {string | undefined} */ (undefined),
    registry: defaultRegistry,
    force: false,
    dryRun: false,
    help: false
  }
  const args = [...argv]
  const nextValue = (flag, index) => {
    const value = args[index + 1]
    if (value === undefined || value.startsWith("-")) throw new Error(`Missing value for ${flag}`)
    return value
  }
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg === "-h" || arg === "--help") options.help = true
    else if (arg === "--force") options.force = true
    else if (arg === "--dry-run") options.dryRun = true
    else if (arg === "--theme") {
      const value = nextValue(arg, index++)
      if (value !== "base" && value !== "effect") throw new Error(`Unknown theme "${value}". Use "base" or "effect".`)
      options.theme = value
    } else if (arg === "--css") options.css = nextValue(arg, index++)
    else if (arg === "--themes-css") options.themesCss = nextValue(arg, index++)
    else if (arg === "--dir") options.dir = nextValue(arg, index++)
    else if (arg === "--registry") options.registry = nextValue(arg, index++)
    else if (arg !== undefined && !arg.startsWith("-") && options.command === undefined) options.command = arg
    else throw new Error(`Unknown argument: ${arg}`)
  }
  return options
}

const writeText = ({ dryRun, path, text }) => {
  if (dryRun) return
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

const relativeCssImport = (fromCss, toThemesCss) => {
  const rel = toPosix(relative(dirname(fromCss), toThemesCss))
  return rel.startsWith(".") ? rel : `./${rel}`
}

/**
 * Sets up Effect UI Components in an Effect UI project:
 * - adds `#ui/*` and `#lib/*` subpath imports to `package.json`
 * - writes or updates `components.json` with the `@effect-ui-components` registry
 * - generates `themes.css` with the starter themes
 * - ensures Tailwind, `effect-ui-components/tailwind.css`, and `themes.css` are imported in the stylesheet
 *
 * @param {{
 *   dir: string
 *   theme?: "base" | "effect"
 *   css?: string
 *   themesCss?: string
 *   registry?: string
 *   force?: boolean
 *   dryRun?: boolean
 *   renderThemesCss: (theme: "base" | "effect") => string
 * }} config
 */
export const initProject = (config) => {
  const dir = config.dir
  const theme = config.theme ?? "base"
  const css = toPosix(config.css ?? detectCssPath(dir))
  const cssDir = posix.dirname(css)
  const themesCss = toPosix(config.themesCss ?? (cssDir === "." ? "themes.css" : `${cssDir}/themes.css`))
  const registry = config.registry ?? defaultRegistry
  const force = config.force ?? false
  const dryRun = config.dryRun ?? false

  /** @type {Array<{ file: string; status: "created" | "updated" | "unchanged" | "skipped"; detail: string }>} */
  const actions = []

  // 1. package.json: subpath imports `#ui/*` and `#lib/*`
  const packagePath = join(dir, "package.json")
  if (existsSync(packagePath)) {
    const manifest = JSON.parse(readFileSync(packagePath, "utf8"))
    const imports = typeof manifest.imports === "object" && manifest.imports !== null ? { ...manifest.imports } : {}
    const added = []
    if (imports["#ui/*"] === undefined) {
      imports["#ui/*"] = "./ui/*.ts"
      added.push("#ui/*")
    }
    if (imports["#lib/*"] === undefined) {
      imports["#lib/*"] = "./lib/*.ts"
      added.push("#lib/*")
    }
    if (added.length > 0) {
      manifest.imports = imports
      writeText({ dryRun, path: packagePath, text: JSON.stringify(manifest, null, 2) + "\n" })
      actions.push({ file: "package.json", status: "updated", detail: `added imports ${added.join(", ")}` })
    } else {
      actions.push({ file: "package.json", status: "unchanged", detail: "imports #ui/* and #lib/* already set" })
    }
  } else {
    actions.push({ file: "package.json", status: "skipped", detail: "no package.json found" })
  }

  // 2. components.json: shadcn registry and aliases
  const componentsPath = join(dir, "components.json")
  const defaultAliases = { components: "#ui", ui: "#ui", lib: "#lib", utils: "#lib/cn" }
  if (existsSync(componentsPath)) {
    const existing = JSON.parse(readFileSync(componentsPath, "utf8"))
    const registries = typeof existing.registries === "object" && existing.registries !== null ? { ...existing.registries } : {}
    const aliases = typeof existing.aliases === "object" && existing.aliases !== null ? { ...existing.aliases } : {}
    const changes = []
    if (registries["@effect-ui-components"] !== registry) {
      registries["@effect-ui-components"] = registry
      changes.push("registry @effect-ui-components")
    }
    for (const [key, value] of Object.entries(defaultAliases)) {
      if (aliases[key] === undefined) {
        aliases[key] = value
        changes.push(`alias ${key}`)
      }
    }
    if (changes.length > 0) {
      existing.aliases = aliases
      existing.registries = registries
      writeText({ dryRun, path: componentsPath, text: JSON.stringify(existing, null, 2) + "\n" })
      actions.push({ file: "components.json", status: "updated", detail: `added ${changes.join(", ")}` })
    } else {
      actions.push({ file: "components.json", status: "unchanged", detail: "registry @effect-ui-components already configured" })
    }
  } else {
    const created = {
      style: "base-nova",
      tailwind: { css, baseColor: "neutral" },
      aliases: defaultAliases,
      registries: { "@effect-ui-components": registry }
    }
    writeText({ dryRun, path: componentsPath, text: JSON.stringify(created, null, 2) + "\n" })
    actions.push({ file: "components.json", status: "created", detail: "configured @effect-ui-components registry" })
  }

  // 3. themes.css: starter themes from Theme.toCss
  const themesPath = join(dir, themesCss)
  if (existsSync(themesPath) && !force) {
    actions.push({ file: themesCss, status: "skipped", detail: "already exists (pass --force to overwrite)" })
  } else {
    const status = existsSync(themesPath) ? "updated" : "created"
    writeText({ dryRun, path: themesPath, text: config.renderThemesCss(theme) })
    actions.push({ file: themesCss, status, detail: `wrote starter themes (default: ${theme})` })
  }

  // 4. Main CSS file: Tailwind, effect-ui-components/tailwind.css, and themes.css
  const cssPath = join(dir, css)
  const themesImport = relativeCssImport(css, themesCss)
  const requiredImports = [
    `@import "tailwindcss";`,
    `@import "effect-ui-components/tailwind.css";`,
    `@import "${themesImport}";`
  ]
  if (existsSync(cssPath)) {
    const current = readFileSync(cssPath, "utf8")
    const missing = requiredImports.filter((line) => !current.includes(line) && !current.includes(line.replaceAll('"', "'")))
    if (missing.length > 0) {
      const next = `${missing.join("\n")}\n${current.startsWith("\n") ? current.slice(1) : current}`
      writeText({ dryRun, path: cssPath, text: next })
      actions.push({ file: css, status: "updated", detail: `added ${missing.length} @import line${missing.length === 1 ? "" : "s"}` })
    } else {
      actions.push({ file: css, status: "unchanged", detail: "CSS imports already present" })
    }
  } else {
    writeText({ dryRun, path: cssPath, text: `${requiredImports.join("\n")}\n` })
    actions.push({ file: css, status: "created", detail: "added Tailwind and theme imports" })
  }

  return { css, themesCss, theme, actions }
}
