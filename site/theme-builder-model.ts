// Pure state, presets and code generation for the interactive Theme Builder.
import { Theme } from "effect-ui-components"

export type StarterId = "base" | "effect"
export type DensityId = keyof typeof Theme.density
export type FontId = "inter" | "system" | "editorial"
export type MotionId = "crisp" | "standard" | "calm"
export type EditableRole =
  | "brand"
  | "brandForeground"
  | "ring"
  | "background"
  | "foreground"
  | "card"
  | "mutedForeground"
  | "primary"
  | "primaryForeground"
  | "destructive"

export interface FontPreset {
  readonly id: FontId
  readonly label: string
  readonly fontSans: string
  readonly fontMono: string
}

export const fontPresets: ReadonlyArray<FontPreset> = [
  {
    id: "inter",
    label: "Inter + JetBrains Mono",
    fontSans: Theme.base.shape.fontSans,
    fontMono: Theme.base.shape.fontMono
  },
  {
    id: "system",
    label: "System UI",
    fontSans: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif`,
    fontMono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`
  },
  {
    id: "editorial",
    label: "Editorial Serif",
    fontSans: `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif`,
    fontMono: Theme.base.shape.fontMono
  }
]

export interface MotionPreset {
  readonly id: MotionId
  readonly label: string
  readonly durationFast: string
  readonly durationSlow: string
  readonly easing: string
}

export const motionPresets: ReadonlyArray<MotionPreset> = [
  { id: "crisp", label: "Crisp (140ms)", durationFast: "140ms", durationSlow: "260ms", easing: "cubic-bezier(0.2, 0, 0, 1)" },
  { id: "standard", label: "Standard (150ms)", durationFast: "150ms", durationSlow: "300ms", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
  { id: "calm", label: "Calm (200ms)", durationFast: "200ms", durationSlow: "360ms", easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
]

export const radiusOptions = ["0px", "4px", "6px", "8px", "12px", "16px"] as const

export const editableRoles: ReadonlyArray<{
  readonly role: EditableRole
  readonly label: string
  readonly hint: string
}> = [
  { role: "brand", label: "Brand", hint: "Selected states, brand buttons, active accents" },
  { role: "brandForeground", label: "Brand text", hint: "Text drawn on brand fills (needs 4.5:1)" },
  { role: "ring", label: "Focus ring", hint: "Keyboard focus outline (needs 3:1)" },
  { role: "background", label: "Background", hint: "Page canvas" },
  { role: "foreground", label: "Foreground", hint: "Body text on background and cards" },
  { role: "card", label: "Card", hint: "Raised surfaces, sidebars and panels" },
  { role: "mutedForeground", label: "Muted text", hint: "Secondary copy and labels (needs 4.5:1)" },
  { role: "primary", label: "Primary", hint: "Default primary action button" },
  { role: "primaryForeground", label: "Primary text", hint: "Text on primary buttons (needs 4.5:1)" },
  { role: "destructive", label: "Destructive", hint: "Delete actions and error states" }
]

export interface ThemePreset {
  readonly id: string
  readonly label: string
  readonly swatch: string
  readonly starter: StarterId
  readonly radius: string
  readonly light: Partial<Theme.Roles>
  readonly dark: Partial<Theme.Roles>
}

export const presets: ReadonlyArray<ThemePreset> = [
  {
    id: "base",
    label: "Base Teal",
    swatch: Theme.base.light.brand,
    starter: "base",
    radius: "6px",
    light: {},
    dark: {}
  },
  {
    id: "effect",
    label: "Effect Mono",
    swatch: Theme.effect.light.brand,
    starter: "effect",
    radius: "8px",
    light: {},
    dark: {}
  },
  {
    id: "violet",
    label: "Violet",
    swatch: "#6d28d9",
    starter: "base",
    radius: "8px",
    light: { brand: "#6d28d9", brandForeground: "#ffffff", ring: "#6d28d9", brandSoft: "#ddd6fe", brandWash: "#f5f3ff" },
    dark: { brand: "#c4b5fd", brandForeground: "#11101a", ring: "#c4b5fd", brandSoft: "#c4b5fd", brandSoftForeground: "#11101a", brandWash: "#1e1b33" }
  },
  {
    id: "cobalt",
    label: "Cobalt",
    swatch: "#1d4ed8",
    starter: "base",
    radius: "6px",
    light: { brand: "#1d4ed8", brandForeground: "#ffffff", ring: "#1d4ed8", brandSoft: "#bfdbfe", brandWash: "#eff6ff" },
    dark: { brand: "#93c5fd", brandForeground: "#0c1424", ring: "#93c5fd", brandSoft: "#93c5fd", brandSoftForeground: "#0c1424", brandWash: "#132038" }
  },
  {
    id: "amber",
    label: "Amber",
    swatch: "#b45309",
    starter: "base",
    radius: "6px",
    light: { brand: "#b45309", brandForeground: "#ffffff", ring: "#b45309", brandSoft: "#fde68a", brandWash: "#fffbeb" },
    dark: { brand: "#fbbf24", brandForeground: "#14100a", ring: "#fbbf24", brandSoft: "#fbbf24", brandSoftForeground: "#14100a", brandWash: "#291f0d" }
  },
  {
    id: "rose",
    label: "Rose",
    swatch: "#be123c",
    starter: "base",
    radius: "8px",
    light: { brand: "#be123c", brandForeground: "#ffffff", ring: "#be123c", brandSoft: "#fecdd3", brandWash: "#fff1f2" },
    dark: { brand: "#fda4af", brandForeground: "#1c0d11", ring: "#fda4af", brandSoft: "#fda4af", brandSoftForeground: "#1c0d11", brandWash: "#2d131a" }
  }
]

export interface BuilderDraft {
  readonly name: string
  readonly presetId: string
  readonly starter: StarterId
  readonly radius: string
  readonly density: DensityId
  readonly font: FontId
  readonly motion: MotionId
  readonly syncRing: boolean
  readonly light: Record<EditableRole, string>
  readonly dark: Record<EditableRole, string>
  readonly extraLight: Partial<Theme.Roles>
  readonly extraDark: Partial<Theme.Roles>
}

const pickEditable = (roles: Theme.Roles): Record<EditableRole, string> => ({
  brand: roles.brand,
  brandForeground: roles.brandForeground,
  ring: roles.ring,
  background: roles.background,
  foreground: roles.foreground,
  card: roles.card,
  mutedForeground: roles.mutedForeground,
  primary: roles.primary,
  primaryForeground: roles.primaryForeground,
  destructive: roles.destructive
})

export const starterOf = (id: StarterId): Theme.Theme => (id === "effect" ? Theme.effect : Theme.base)

export const draftFromPreset = (preset: ThemePreset, name = preset.id === "base" ? "acme" : preset.id): BuilderDraft => {
  const from = starterOf(preset.starter)
  const mergedLight: Theme.Roles = { ...from.light, ...preset.light }
  const mergedDark: Theme.Roles = { ...from.dark, ...preset.dark }
  return {
    name,
    presetId: preset.id,
    starter: preset.starter,
    radius: preset.radius,
    density: "comfortable",
    font: "inter",
    motion: preset.starter === "effect" ? "standard" : "crisp",
    syncRing: true,
    light: pickEditable(mergedLight),
    dark: pickEditable(mergedDark),
    extraLight: preset.light,
    extraDark: preset.dark
  }
}

const tokenPattern = /^[a-z][a-z0-9-]*$/

export const sanitizeTokenName = (raw: string): string => {
  const trimmed = raw.trim().toLowerCase()
  return tokenPattern.test(trimmed) ? trimmed : "custom"
}

const cleanColor = (value: string, fallback: string): string => {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : fallback
}

export const buildTheme = (draft: BuilderDraft): Theme.Theme => {
  const from = starterOf(draft.starter)
  const font = fontPresets.find((f) => f.id === draft.font) ?? fontPresets[0]!
  const motion = motionPresets.find((m) => m.id === draft.motion) ?? motionPresets[0]!
  const lightOverrides: Partial<Record<keyof Theme.Roles, string>> = { ...draft.extraLight }
  const darkOverrides: Partial<Record<keyof Theme.Roles, string>> = { ...draft.extraDark }
  for (const { role } of editableRoles) {
    lightOverrides[role] = cleanColor(draft.light[role], from.light[role])
    darkOverrides[role] = cleanColor(draft.dark[role], from.dark[role])
  }
  // Keep cardForeground and popoverForeground aligned when foreground changes so contrast stays consistent.
  const lightFg = lightOverrides.foreground
  if (lightFg !== undefined && lightFg !== from.light.foreground) {
    lightOverrides.cardForeground = lightFg
    lightOverrides.popoverForeground = lightFg
  }
  const darkFg = darkOverrides.foreground
  if (darkFg !== undefined && darkFg !== from.dark.foreground) {
    darkOverrides.cardForeground = darkFg
    darkOverrides.popoverForeground = darkFg
  }
  return Theme.make({
    name: sanitizeTokenName(draft.name),
    from,
    light: lightOverrides,
    dark: darkOverrides,
    shape: {
      radius: draft.radius,
      spacing: Theme.density[draft.density],
      fontSans: font.fontSans,
      fontMono: font.fontMono,
      durationFast: motion.durationFast,
      durationSlow: motion.durationSlow,
      easing: motion.easing
    }
  })
}

const diffRecord = <T extends Record<string, string>>(current: T, baseline: T): Array<readonly [string, string]> =>
  Object.entries(current).filter(([key, value]) => baseline[key] !== value)

const formatObject = (entries: ReadonlyArray<readonly [string, string]>, indent: string): string =>
  entries.length === 0
    ? "{}"
    : `{\n${entries.map(([key, value]) => `${indent}  ${key}: ${JSON.stringify(value)}`).join(",\n")}\n${indent}}`

/** Generates a minimal `Theme.make(...)` call containing only what differs from the starter theme. */
export const formatThemeMake = (draft: BuilderDraft, theme: Theme.Theme): string => {
  const from = starterOf(draft.starter)
  const lightDiff = diffRecord(theme.light, from.light)
  const darkDiff = diffRecord(theme.dark, from.dark)
  const shapeDiff = diffRecord(theme.shape, from.shape)
  const varName = theme.name.replace(/-([a-z0-9])/g, (_, ch: string) => ch.toUpperCase())

  const lines = [
    `import { Theme } from "effect-ui-components"`,
    ``,
    `export const ${varName} = Theme.make({`,
    `  name: ${JSON.stringify(theme.name)},`,
    `  from: Theme.${draft.starter},`
  ]
  if (lightDiff.length > 0) lines.push(`  light: ${formatObject(lightDiff, "  ")},`)
  if (darkDiff.length > 0) lines.push(`  dark: ${formatObject(darkDiff, "  ")},`)
  if (shapeDiff.length > 0) lines.push(`  shape: ${formatObject(shapeDiff, "  ")},`)
  // Remove trailing comma on the last property for clean formatting.
  const last = lines[lines.length - 1]
  if (last !== undefined && last.endsWith(",")) lines[lines.length - 1] = last.slice(0, -1)
  lines.push(`})`, ``, `export const css = Theme.toCss({ theme: ${varName}, isDefault: true })`)
  return lines.join("\n")
}

/** Generates a Vitest test that fails CI whenever a colour change breaks WCAG AA contrast. */
export const formatThemeTest = (theme: Theme.Theme): string => {
  const varName = theme.name.replace(/-([a-z0-9])/g, (_, ch: string) => ch.toUpperCase())
  return [
    `import { Theme } from "effect-ui-components"`,
    `import { expect, it } from "vitest"`,
    `import { ${varName} } from "./theme.ts"`,
    ``,
    `it("${theme.name} passes WCAG contrast in light and dark", () => {`,
    `  expect(Theme.audit(${varName}).filter((check) => !check.passes)).toEqual([])`,
    `})`
  ].join("\n")
}

/** Rewrites `Theme.toCss` to target `[data-preview-theme="custom"]` so the preview stays isolated from page chrome. */
export const scopedPreviewCss = (theme: Theme.Theme): string =>
  Theme.toCss({ theme }).replaceAll(`[data-theme="${theme.name}"]`, `[data-preview-theme="custom"]`)
