#!/usr/bin/env node
import { resolve } from "node:path"
import { Theme } from "../dist/index.js"
import { initProject, parseArgs } from "./init.mjs"

const helpText = `effect-ui-components — set up Effect UI Components in your project

Usage:
  bunx effect-ui-components init [options]

Options:
  --theme <base|effect>  Default theme in themes.css (default: base)
  --css <path>           Main stylesheet path (default: auto-detected or src/app.css)
  --themes-css <path>    Path to write generated themes.css
  --registry <url>       Custom shadcn registry URL template
  --dir <path>           Target project directory (default: current directory)
  --force                Overwrite an existing themes.css
  --dry-run              Show changes without writing files
  -h, --help             Show this help message
`

try {
  const options = parseArgs(process.argv.slice(2))
  if (options.help || options.command === undefined) {
    console.log(helpText)
    process.exit(0)
  }
  if (options.command !== "init") {
    console.error(`Unknown command "${options.command}".\n\n${helpText}`)
    process.exit(1)
  }
  const result = initProject({
    dir: resolve(options.dir ?? process.cwd()),
    theme: options.theme,
    ...(options.css === undefined ? {} : { css: options.css }),
    ...(options.themesCss === undefined ? {} : { themesCss: options.themesCss }),
    registry: options.registry,
    force: options.force,
    dryRun: options.dryRun,
    renderThemesCss: (selected) => {
      const primary = selected === "effect" ? Theme.effect : Theme.base
      const secondary = selected === "effect" ? Theme.base : Theme.effect
      return [Theme.toCss({ theme: primary, isDefault: true }), Theme.toCss({ theme: secondary })].join("\n")
    }
  })

  if (options.dryRun) console.log("Dry run — no files written:\n")
  for (const action of result.actions) {
    console.log(`  ${action.status.padEnd(9)} ${action.file} (${action.detail})`)
  }
  console.log("\nNext: add components with the shadcn CLI:\n")
  console.log("  bunx shadcn@latest add @effect-ui-components/button @effect-ui-components/dialog")
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
