import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Theme } from "effect-ui-components"
import { afterEach, describe, expect, it } from "vitest"
import { defaultRegistry, detectCssPath, initProject, parseArgs } from "../bin/init.mjs"

const renderThemesCss = (selected: "base" | "effect") => {
  const primary = selected === "effect" ? Theme.effect : Theme.base
  const secondary = selected === "effect" ? Theme.base : Theme.effect
  return [Theme.toCss({ theme: primary, isDefault: true }), Theme.toCss({ theme: secondary })].join("\n")
}

const dirs: Array<string> = []
const makeDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "effect-ui-components-init-test-"))
  dirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe("parseArgs", () => {
  it("parses init flags", () => {
    expect(parseArgs(["init", "--theme", "effect", "--css", "src/main.css", "--dry-run", "--force"])).toEqual({
      command: "init",
      theme: "effect",
      css: "src/main.css",
      themesCss: undefined,
      dir: undefined,
      registry: defaultRegistry,
      force: true,
      dryRun: true,
      help: false
    })
  })

  it("rejects unknown themes and unknown flags", () => {
    expect(() => parseArgs(["init", "--theme", "neon"])).toThrow(/Unknown theme/)
    expect(() => parseArgs(["init", "--bogus"])).toThrow(/Unknown argument/)
  })
})

describe("initProject", () => {
  it("sets up a fresh project and is idempotent on a second run", () => {
    const dir = makeDir()
    mkdirSync(join(dir, "src"))
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo", type: "module" }, null, 2) + "\n")

    const first = initProject({ dir, renderThemesCss })
    expect(first.css).toBe("src/app.css")
    expect(first.themesCss).toBe("src/themes.css")
    expect(first.actions.map((a) => `${a.file}:${a.status}`)).toEqual([
      "package.json:updated",
      "components.json:created",
      "src/themes.css:created",
      "src/app.css:created"
    ])

    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
    expect(pkg.imports).toEqual({ "#ui/*": "./ui/*.ts", "#lib/*": "./lib/*.ts" })

    const components = JSON.parse(readFileSync(join(dir, "components.json"), "utf8"))
    expect(components.registries["@effect-ui-components"]).toBe(defaultRegistry)
    expect(components.tailwind.css).toBe("src/app.css")

    const css = readFileSync(join(dir, "src/app.css"), "utf8")
    expect(css).toContain('@import "tailwindcss";')
    expect(css).toContain('@import "effect-ui-components/tailwind.css";')
    expect(css).toContain('@import "./themes.css";')

    const themes = readFileSync(join(dir, "src/themes.css"), "utf8")
    expect(themes).toContain(':root,\n[data-theme="base"] {')
    expect(themes).toContain('[data-theme="effect"] {')

    const second = initProject({ dir, renderThemesCss })
    expect(second.actions.map((a) => `${a.file}:${a.status}`)).toEqual([
      "package.json:unchanged",
      "components.json:unchanged",
      "src/themes.css:skipped",
      "src/app.css:unchanged"
    ])
  })

  it("merges with existing components.json, package.json imports, and CSS without clobbering", () => {
    const dir = makeDir()
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "demo", imports: { "#app/*": "./app/*.ts" } }, null, 2) + "\n"
    )
    writeFileSync(
      join(dir, "components.json"),
      JSON.stringify({ registries: { "@acme": "https://acme.example/r/{name}.json" }, aliases: { ui: "#custom-ui" } }, null, 2) + "\n"
    )
    writeFileSync(join(dir, "app.css"), '@import "tailwindcss";\nbody { margin: 0; }\n')

    expect(detectCssPath(dir)).toBe("app.css")
    initProject({ dir, theme: "effect", renderThemesCss })

    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
    expect(pkg.imports).toEqual({ "#app/*": "./app/*.ts", "#ui/*": "./ui/*.ts", "#lib/*": "./lib/*.ts" })

    const components = JSON.parse(readFileSync(join(dir, "components.json"), "utf8"))
    expect(components.registries["@acme"]).toBe("https://acme.example/r/{name}.json")
    expect(components.registries["@effect-ui-components"]).toBe(defaultRegistry)
    expect(components.aliases.ui).toBe("#custom-ui")
    expect(components.aliases.utils).toBe("#lib/cn")

    const css = readFileSync(join(dir, "app.css"), "utf8")
    expect(css).toContain("body { margin: 0; }")
    expect(css).toContain('@import "effect-ui-components/tailwind.css";')
    expect(css).toContain('@import "./themes.css";')
    expect(css.match(/@import "tailwindcss";/g)).toHaveLength(1)

    const themes = readFileSync(join(dir, "themes.css"), "utf8")
    expect(themes).toContain(':root,\n[data-theme="effect"] {')
  })

  it("supports --dry-run without modifying files", () => {
    const dir = makeDir()
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo" }) + "\n")
    const result = initProject({ dir, dryRun: true, renderThemesCss })
    expect(result.actions.find((a) => a.file === "components.json")?.status).toBe("created")
    expect(readFileSync(join(dir, "package.json"), "utf8")).not.toContain("#ui/*")
  })
})
