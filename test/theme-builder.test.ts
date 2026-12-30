import { Theme } from "effect-ui-components"
import { describe, expect, it } from "vitest"
import {
  buildTheme,
  draftFromPreset,
  formatThemeMake,
  formatThemeTest,
  presets,
  sanitizeTokenName,
  scopedPreviewCss
} from "../site/theme-builder-model.ts"

describe("theme builder model", () => {
  it.each(presets)("preset %s passes every WCAG contrast check in light and dark", (preset) => {
    const theme = buildTheme(draftFromPreset(preset))
    const failing = Theme.audit(theme).filter((check) => !check.passes)
    expect(failing).toEqual([])
  })

  it("produces a minimal Theme.make snippet containing only changed fields", () => {
    const violet = presets.find((p) => p.id === "violet")!
    const draft = draftFromPreset(violet, "acme")
    const theme = buildTheme(draft)
    const code = formatThemeMake(draft, theme)
    expect(code).toContain('import { Theme } from "effect-ui-components"')
    expect(code).toContain('name: "acme"')
    expect(code).toContain("from: Theme.base")
    expect(code).toContain('brand: "#6d28d9"')
    expect(code).not.toContain("chart1")
  })

  it("generates a ready-to-run WCAG contrast test snippet", () => {
    const theme = buildTheme(draftFromPreset(presets[0]!, "acme-app"))
    const testCode = formatThemeTest(theme)
    expect(testCode).toContain("Theme.audit(acmeApp)")
    expect(testCode).toContain("toEqual([])")
  })

  it("isolates preview CSS under data-preview-theme", () => {
    const theme = buildTheme(draftFromPreset(presets[0]!, "acme"))
    const css = scopedPreviewCss(theme)
    expect(css).toContain('[data-preview-theme="custom"] {')
    expect(css).toContain('[data-preview-theme="custom"].dark')
    expect(css).not.toContain('[data-theme="acme"]')
  })

  it("falls back safely for invalid theme names and detects failing contrast edits", () => {
    expect(sanitizeTokenName("My Bad Name")).toBe("custom")
    const draft = draftFromPreset(presets[0]!, "low-contrast")
    const broken = buildTheme({
      ...draft,
      light: { ...draft.light, mutedForeground: "#d4d4d4" }
    })
    expect(Theme.audit(broken).some((check) => !check.passes)).toBe(true)
  })
})
