import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { installCommand, templates } from "../site/templates-data.ts"

const registry = JSON.parse(readFileSync("public/r/registry.json", "utf8")) as {
  readonly items: ReadonlyArray<{ readonly name: string }>
}
const available = new Set(registry.items.map((item) => item.name))

describe("starter templates", () => {
  it.each(templates)("$title only references components that exist in the registry", (template) => {
    const missing = template.components.filter((name) => !available.has(name))
    expect(missing).toEqual([])
    expect(installCommand(template)).toContain("@effect-ui-components/")
    expect(template.code).toContain("Html.component")
  })
})
