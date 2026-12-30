// The interactive Theme Builder: tweak colours, radius, density, fonts and motion,
// see live components update immediately, check every pair against WCAG AA via
// `Theme.audit`, and copy `Theme.make` or CSS out.
import { Effect, Layer, Schema } from "effect"
import { Command, UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Theme } from "effect-ui-components"
import { version } from "../package.json"
import { AgentStatus } from "#ui/agent-status"
import { Alert, AlertDescription, AlertTitle } from "#ui/alert"
import { Badge } from "#ui/badge"
import { Button } from "#ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "#ui/card"
import { CodeBlock } from "#ui/code-block"
import { Input } from "#ui/input"
import { StatCard } from "#ui/stat-card"
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from "#ui/table"
import { cn } from "#lib/cn"
import { prose } from "./doc-page.ts"
import { Eyebrow, page, sectionTitle } from "./shell.ts"
import {
  buildTheme,
  type BuilderDraft,
  type DensityId,
  draftFromPreset,
  type EditableRole,
  editableRoles,
  type FontId,
  fontPresets,
  formatThemeMake,
  formatThemeTest,
  type MotionId,
  motionPresets,
  presets,
  radiusOptions,
  scopedPreviewCss,
  type StarterId
} from "./theme-builder-model.ts"

const previewStyleId = "theme-builder-preview-style"
const writePreviewStyle = (css: string) => {
  let element = document.getElementById(previewStyleId)
  if (element === null) {
    element = document.createElement("style")
    element.id = previewStyleId
    document.head.append(element)
  }
  element.textContent = css
}

const SyncPreview = Command.make("theme-builder/SyncPreview", { args: { css: Schema.String } }, ({ css }) =>
  Effect.sync(() => writePreviewStyle(css))
)

const Mode = Schema.Literals(["light", "dark"])
const OutputTab = Schema.Literals(["ts", "css", "test"])

const RoleRecord = Schema.Struct({
  brand: Schema.String,
  brandForeground: Schema.String,
  ring: Schema.String,
  background: Schema.String,
  foreground: Schema.String,
  card: Schema.String,
  mutedForeground: Schema.String,
  primary: Schema.String,
  primaryForeground: Schema.String,
  destructive: Schema.String
})

const Model = Schema.Struct({
  name: Schema.String,
  presetId: Schema.String,
  starter: Schema.Literals(["base", "effect"]),
  radius: Schema.String,
  density: Schema.Literals(["compact", "comfortable", "spacious"]),
  font: Schema.Literals(["inter", "system", "editorial"]),
  motion: Schema.Literals(["crisp", "standard", "calm"]),
  syncRing: Schema.Boolean,
  editMode: Mode,
  previewDark: Schema.Boolean,
  outputTab: OutputTab,
  showAllChecks: Schema.Boolean,
  light: RoleRecord,
  dark: RoleRecord
})

type Model = typeof Model.Type

const Message = UiSchema.TaggedEnum({
  PickedPreset: { id: Schema.String },
  ChangedName: { value: Schema.String },
  PickedStarter: { starter: Schema.Literals(["base", "effect"]) },
  PickedRadius: { radius: Schema.String },
  PickedDensity: { density: Schema.Literals(["compact", "comfortable", "spacious"]) },
  PickedFont: { font: Schema.Literals(["inter", "system", "editorial"]) },
  PickedMotion: { motion: Schema.Literals(["crisp", "standard", "calm"]) },
  ToggledSyncRing: {},
  PickedEditMode: { mode: Mode },
  ToggledPreviewDark: {},
  PickedOutputTab: { tab: OutputTab },
  ToggledAllChecks: {},
  ChangedColor: {
    mode: Mode,
    role: Schema.Literals([
      "brand",
      "brandForeground",
      "ring",
      "background",
      "foreground",
      "card",
      "mutedForeground",
      "primary",
      "primaryForeground",
      "destructive"
    ]),
    value: Schema.String
  },
  Reset: {}
})

const toDraft = (model: Model): BuilderDraft => {
  const preset = presets.find((p) => p.id === model.presetId) ?? presets[0]!
  return {
    name: model.name,
    presetId: model.presetId,
    starter: model.starter,
    radius: model.radius,
    density: model.density,
    font: model.font,
    motion: model.motion,
    syncRing: model.syncRing,
    light: model.light,
    dark: model.dark,
    extraLight: preset.starter === model.starter ? preset.light : {},
    extraDark: preset.starter === model.starter ? preset.dark : {}
  }
}

const modelFromPreset = (presetId: string, prev?: Pick<Model, "editMode" | "previewDark" | "outputTab" | "showAllChecks">): Model => {
  const preset = presets.find((p) => p.id === presetId) ?? presets[0]!
  const draft = draftFromPreset(preset)
  return {
    name: draft.name,
    presetId: draft.presetId,
    starter: draft.starter,
    radius: draft.radius,
    density: draft.density,
    font: draft.font,
    motion: draft.motion,
    syncRing: draft.syncRing,
    editMode: prev?.editMode ?? "light",
    previewDark: prev?.previewDark ?? false,
    outputTab: prev?.outputTab ?? "ts",
    showAllChecks: prev?.showAllChecks ?? false,
    light: draft.light,
    dark: draft.dark
  }
}

const syncOf = (model: Model) => SyncPreview.make({ css: scopedPreviewCss(buildTheme(toDraft(model))) }).pipe(Command.asNoop)

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/(?<=[a-z])(\d)/g, "-$1")
const words = (name: string) => kebab(name).replaceAll("-", " ")
const hexOrFallback = (value: string, fallback: string) => (/^#[0-9a-f]{6}$/i.test(value.trim()) ? value.trim() : fallback)

const pillButton = (active: boolean) =>
  cn(
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors",
    active ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-accent"
  )

const initial = modelFromPreset("base")
writePreviewStyle(scopedPreviewCss(buildTheme(toDraft(initial))))

const ThemeBuilder = Html.component({
  name: "ThemeBuilder",
  model: Model,
  message: Message
}).make({
  init: () => initial,
  update: {
    PickedPreset: ($, { id }) => {
      const next = modelFromPreset(id, $.model)
      return $.set(next).run(syncOf(next))
    },
    ChangedName: ($, { value }) => {
      const next = { ...$.model, name: value }
      return $.set(next).run(syncOf(next))
    },
    PickedStarter: ($, { starter }) => {
      const next = { ...$.model, starter: starter as StarterId }
      return $.set(next).run(syncOf(next))
    },
    PickedRadius: ($, { radius }) => {
      const next = { ...$.model, radius }
      return $.set(next).run(syncOf(next))
    },
    PickedDensity: ($, { density }) => {
      const next = { ...$.model, density: density as DensityId }
      return $.set(next).run(syncOf(next))
    },
    PickedFont: ($, { font }) => {
      const next = { ...$.model, font: font as FontId }
      return $.set(next).run(syncOf(next))
    },
    PickedMotion: ($, { motion }) => {
      const next = { ...$.model, motion: motion as MotionId }
      return $.set(next).run(syncOf(next))
    },
    ToggledSyncRing: ($) => {
      const syncRing = !$.model.syncRing
      const next: Model = syncRing
        ? {
            ...$.model,
            syncRing,
            light: { ...$.model.light, ring: $.model.light.brand },
            dark: { ...$.model.dark, ring: $.model.dark.brand }
          }
        : { ...$.model, syncRing }
      return $.set(next).run(syncOf(next))
    },
    PickedEditMode: ($, { mode }) => $.set({ ...$.model, editMode: mode, previewDark: mode === "dark" }),
    ToggledPreviewDark: ($) => {
      const previewDark = !$.model.previewDark
      return $.set({ ...$.model, previewDark, editMode: previewDark ? "dark" : "light" })
    },
    PickedOutputTab: ($, { tab }) => $.set({ ...$.model, outputTab: tab }),
    ToggledAllChecks: ($) => $.set({ ...$.model, showAllChecks: !$.model.showAllChecks }),
    ChangedColor: ($, { mode, role, value }) => {
      const palette = { ...$.model[mode], [role]: value }
      if (role === "brand" && $.model.syncRing) palette.ring = value
      const next = { ...$.model, [mode]: palette }
      return $.set(next).run(syncOf(next))
    },
    Reset: ($) => {
      const next = modelFromPreset($.model.presetId, $.model)
      return $.set(next).run(syncOf(next))
    }
  },
  view: (h, model) => {
    const draft = toDraft(model)
    const theme = buildTheme(draft)
    const audit = Theme.audit(theme)
    const failures = audit.filter((check) => !check.passes)
    const currentPalette = model[model.editMode]
    const outputCode =
      model.outputTab === "ts"
        ? formatThemeMake(draft, theme)
        : model.outputTab === "css"
        ? Theme.toCss({ theme, isDefault: true })
        : formatThemeTest(theme)
    const outputTitle =
      model.outputTab === "ts" ? "theme.ts" : model.outputTab === "css" ? "themes.css" : "theme.test.ts"
    const nameValid = /^[a-z][a-z0-9-]*$/.test(model.name.trim())

    return page(h, {
      page: "themes",
      content: [
        h.section.class("relative border-b px-5 pt-16 pb-12 sm:px-10 lg:pt-20").children(
          h.div.class("grid-lines pointer-events-none absolute inset-0").attr("aria-hidden", "true"),
          h.div.class("relative").children(
            Eyebrow(h).children("// Theme builder"),
            h.h1.class("m-0 mt-4 max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-[48px] sm:leading-[1.1]").children(
              "Build a theme, checked for contrast"
            ),
            h.p.class("m-0 mt-5 max-w-2xl text-lg text-pretty text-muted-foreground").children(
              ...prose(
                h,
                "Pick colours, radius, density, fonts and motion. Every component updates live, `Theme.audit` checks all " +
                  `${audit.length} light and dark pairs against WCAG AA as you go, and you copy out a minimal \`Theme.make\` call or CSS.`
              )
            ),
            h.div.class("mt-8 flex flex-wrap items-center gap-2").attr("role", "group").attr("aria-label", "Starter presets").children(
              ...presets.map((preset) =>
                h.button
                  .key(preset.id)
                  .attrs({ type: "button", "aria-pressed": model.presetId === preset.id ? "true" : "false" })
                  .class(pillButton(model.presetId === preset.id))
                  .on("click", Message.PickedPreset({ id: preset.id }))
                  .children(
                    h.span
                      .class("size-3 rounded-full border border-foreground/20")
                      .attr("style", `background: ${preset.swatch}`)
                      .attr("aria-hidden", "true"),
                    preset.label
                  )
              )
            )
          )
        ),

        // Builder workspace: controls on the left, live preview + contrast status on the right
        h.section.class("border-b px-5 py-12 sm:px-10").attr("aria-labelledby", "builder-workspace").children(
          h.h2.attr("id", "builder-workspace").class("sr-only").children("Theme controls and live preview"),
          h.div.class("grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start").children(
            // Controls column
            h.div.class("grid gap-6 rounded-xl border bg-card p-5").children(
              h.div.class("flex items-center justify-between gap-2").children(
                h.h3.class("m-0 text-sm font-semibold").children("Tokens"),
                h.button
                  .attr("type", "button")
                  .class("rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground")
                  .on("click", Message.Reset())
                  .children("Reset")
              ),

              // Theme name + base
              h.div.class("grid gap-4 sm:grid-cols-2").children(
                h.label.class("grid gap-1.5 text-xs font-medium").children(
                  h.span.children("Theme name"),
                  h.input
                    .attrs({ type: "text", value: model.name, "aria-invalid": nameValid ? "false" : "true" })
                    .class("h-9 rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground")
                    .on("input", ({ value }) => Message.ChangedName({ value })),
                  nameValid
                    ? h.span.class("text-[11px] font-normal text-muted-foreground").children(`data-theme="${theme.name}"`)
                    : h.span.class("text-[11px] font-normal text-destructive").children("Lowercase letters, digits and hyphens")
                ),
                h.label.class("grid gap-1.5 text-xs font-medium").children(
                  h.span.children("Extends"),
                  h.select
                    .class("h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground")
                    .on("change", ({ value }) => Message.PickedStarter({ starter: value === "effect" ? "effect" : "base" }))
                    .children(
                      h.option.attrs({ value: "base" }).selected(model.starter === "base").children("Theme.base"),
                      h.option.attrs({ value: "effect" }).selected(model.starter === "effect").children("Theme.effect")
                    ),
                  h.span.class("text-[11px] font-normal text-muted-foreground").children("Diffs against this theme")
                )
              ),

              // Colours
              h.div.class("grid gap-3 border-t pt-5").children(
                h.div.class("flex flex-wrap items-center justify-between gap-2").children(
                  h.span.class("font-mono text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase").children("Colours"),
                  h.div.class("flex gap-1").attr("role", "group").attr("aria-label", "Editing colour mode").children(
                    h.button
                      .attrs({ type: "button", "aria-pressed": model.editMode === "light" ? "true" : "false" })
                      .class(pillButton(model.editMode === "light"))
                      .on("click", Message.PickedEditMode({ mode: "light" }))
                      .children("Light"),
                    h.button
                      .attrs({ type: "button", "aria-pressed": model.editMode === "dark" ? "true" : "false" })
                      .class(pillButton(model.editMode === "dark"))
                      .on("click", Message.PickedEditMode({ mode: "dark" }))
                      .children("Dark")
                  )
                ),
                h.label.class("flex items-center gap-2 text-xs text-muted-foreground").children(
                  h.input
                    .attrs({ type: "checkbox" })
                    .checked(model.syncRing)
                    .on("change", Message.ToggledSyncRing()),
                  "Match focus ring to brand colour"
                ),
                h.div.class("grid gap-2.5").children(
                  ...editableRoles.map(({ label, role }) => {
                    const value = currentPalette[role]
                    const disabled = role === "ring" && model.syncRing
                    return h.div.key(`${model.editMode}-${role}`).class("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2").children(
                      h.label.attr("for", `hex-${role}`).class("text-xs font-medium text-foreground").children(label),
                      h.div.class("flex items-center gap-1.5").children(
                        h.input
                          .attrs({
                            type: "color",
                            value: hexOrFallback(value, "#000000"),
                            "aria-label": `${label} colour picker (${model.editMode})`,
                            ...(disabled ? { disabled: "" } : {})
                          })
                          .class("h-8 w-8 cursor-pointer rounded border border-input bg-background p-0.5 disabled:opacity-50")
                          .on("input", ({ value: next }) => Message.ChangedColor({ mode: model.editMode, role: role as EditableRole, value: next })),
                        h.input
                          .attrs({
                            id: `hex-${role}`,
                            type: "text",
                            value,
                            ...(disabled ? { disabled: "" } : {})
                          })
                          .class("h-8 w-24 rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground disabled:opacity-50")
                          .on("input", ({ value: next }) => Message.ChangedColor({ mode: model.editMode, role: role as EditableRole, value: next }))
                      )
                    )
                  })
                )
              ),

              // Shape: radius, density, fonts, motion
              h.div.class("grid gap-4 border-t pt-5").children(
                h.span.class("font-mono text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase").children("Shape"),
                h.div.class("grid gap-1.5").children(
                  h.span.class("text-xs font-medium").children("Radius"),
                  h.div.class("flex flex-wrap gap-1.5").attr("role", "group").attr("aria-label", "Border radius").children(
                    ...radiusOptions.map((radius) =>
                      h.button
                        .key(radius)
                        .attrs({ type: "button", "aria-pressed": model.radius === radius ? "true" : "false" })
                        .class(pillButton(model.radius === radius))
                        .on("click", Message.PickedRadius({ radius }))
                        .children(radius)
                    )
                  )
                ),
                h.div.class("grid gap-1.5").children(
                  h.span.class("text-xs font-medium").children("Density"),
                  h.div.class("flex flex-wrap gap-1.5").attr("role", "group").attr("aria-label", "Density").children(
                    ...(["compact", "comfortable", "spacious"] as const).map((density) =>
                      h.button
                        .key(density)
                        .attrs({ type: "button", "aria-pressed": model.density === density ? "true" : "false" })
                        .class(cn(pillButton(model.density === density), "capitalize"))
                        .on("click", Message.PickedDensity({ density }))
                        .children(density)
                    )
                  )
                ),
                h.div.class("grid gap-3 sm:grid-cols-2").children(
                  h.label.class("grid gap-1.5 text-xs font-medium").children(
                    h.span.children("Fonts"),
                    h.select
                      .class("h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground")
                      .on("change", ({ value }) => Message.PickedFont({ font: (value === "system" || value === "editorial" ? value : "inter") }))
                      .children(
                        ...fontPresets.map((f) => h.option.key(f.id).attrs({ value: f.id }).selected(model.font === f.id).children(f.label))
                      )
                  ),
                  h.label.class("grid gap-1.5 text-xs font-medium").children(
                    h.span.children("Motion"),
                    h.select
                      .class("h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground")
                      .on("change", ({ value }) => Message.PickedMotion({ motion: (value === "standard" || value === "calm" ? value : "crisp") }))
                      .children(
                        ...motionPresets.map((m) => h.option.key(m.id).attrs({ value: m.id }).selected(model.motion === m.id).children(m.label))
                      )
                  )
                )
              )
            ),

            // Right column: contrast summary + live preview
            h.div.class("grid gap-6").children(
              // Real-time WCAG audit status
              h.div
                .attr("role", "status")
                .class(
                  cn(
                    "grid gap-3 rounded-xl border p-4",
                    failures.length === 0 ? "border-success/40 bg-card" : "border-destructive/50 bg-card"
                  )
                )
                .children(
                  h.div.class("flex flex-wrap items-center justify-between gap-2").children(
                    h.div.class("flex items-center gap-2").children(
                      h.span
                        .class(cn("font-mono text-xs font-semibold uppercase", failures.length === 0 ? "text-success" : "text-destructive"))
                        .children(failures.length === 0 ? "WCAG AA PASS" : "WCAG AA FAIL"),
                      h.span.class("text-sm font-medium").children(
                        failures.length === 0
                          ? `All ${audit.length} light and dark contrast checks pass`
                          : `${failures.length} of ${audit.length} contrast checks fail`
                      )
                    ),
                    h.button
                      .attrs({ type: "button", "aria-expanded": model.showAllChecks ? "true" : "false" })
                      .class("rounded-md border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground")
                      .on("click", Message.ToggledAllChecks())
                      .children(model.showAllChecks ? "Hide contrast table" : "Inspect all checks")
                  ),
                  ...(failures.length > 0
                    ? [
                        h.ul.class("m-0 grid list-none gap-1 p-0 text-xs").children(
                          ...failures.slice(0, 6).map((check) =>
                            h.li.key(`${check.mode}-${check.foreground}-${check.background}`).class("flex flex-wrap items-center justify-between gap-2 rounded bg-muted/60 px-2.5 py-1.5").children(
                              h.span.children(
                                h.span.class("font-mono uppercase text-muted-foreground").children(`${check.mode} · `),
                                `${words(check.foreground)} on ${words(check.background)}`
                              ),
                              h.span.class("font-mono font-semibold text-destructive tabular-nums").children(
                                `${check.ratio === undefined ? "non-hex" : `${check.ratio.toFixed(2)}:1`} (needs ${check.needs}:1)`
                              )
                            )
                          )
                        )
                      ]
                    : [])
                ),

              // Isolated live preview sandbox
              h.div
                .attrs({ "data-preview-theme": "custom" })
                .class(cn("grid gap-5 rounded-xl border bg-background p-6 font-sans text-foreground", model.previewDark ? "dark" : ""))
                .children(
                  h.div.class("flex flex-wrap items-center justify-between gap-2 border-b pb-4").children(
                    h.div.class("grid gap-0.5").children(
                      h.span.class("font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase").children("// Live preview"),
                      h.h3.class("m-0 text-base font-semibold").children(`data-theme="${theme.name}" · ${model.previewDark ? "dark" : "light"}`)
                    ),
                    h.button
                      .attrs({ type: "button", "aria-pressed": model.previewDark ? "true" : "false" })
                      .class("rounded-md border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent")
                      .on("click", Message.ToggledPreviewDark())
                      .children(model.previewDark ? "Preview light" : "Preview dark")
                  ),

                  // Buttons + Badges
                  h.div.class("flex flex-wrap items-center gap-2").children(
                    Button(h, { variant: "brand" }).children("Deploy theme"),
                    Button(h, { variant: "default" }).children("Primary"),
                    Button(h, { variant: "secondary" }).children("Secondary"),
                    Button(h, { variant: "outline" }).children("Outline"),
                    Button(h, { variant: "destructive" }).children("Delete")
                  ),
                  h.div.class("flex flex-wrap items-center gap-2").children(
                    Badge(h, { variant: "brand" }).children(`v${version}`),
                    Badge(h, { variant: "secondary" }).children("Schema verified"),
                    AgentStatus(h, { state: "working", label: "Auditing tokens" }),
                    AgentStatus(h, { state: "waiting", label: "Needs approval" }),
                    AgentStatus(h, { state: "done", label: "Ready" })
                  ),

                  // Stat cards + Form card
                  h.div.class("grid gap-4 sm:grid-cols-2").children(
                    StatCard(h, { label: "Contrast checks", value: `${audit.length - failures.length}/${audit.length}`, change: failures.length === 0 ? "AA" : `${failures.length} fail`, trend: failures.length === 0 ? "up" : "down", period: "light + dark" }),
                    StatCard(h, { label: "Corner radius", value: theme.shape.radius, change: model.density, trend: "flat", period: theme.shape.spacing })
                  ),
                  Card(h).children(
                    CardHeader(h).children(
                      CardTitle(h).children("Workspace settings"),
                      CardDescription(h).children("Controls inside this card inherit your live tokens.")
                    ),
                    CardContent(h).children(
                      h.div.class("grid gap-3").children(
                        h.label.class("grid gap-1.5 text-xs font-medium").children(
                          h.span.children("Project name"),
                          Input(h, { props: { value: theme.name }, onUpdate: ({ value }) => Message.ChangedName({ value }) })
                            .attr("placeholder", "effect-ui-app")
                        ),
                        Alert(h, { variant: "info" }).children(
                          AlertTitle(h).children("Focus rings and radii update live"),
                          AlertDescription(h).children("Press Tab through these controls to inspect your focus ring contrast.")
                        )
                      )
                    ),
                    CardFooter(h).children(
                      Button(h, { variant: "brand", size: "sm" }).children("Save changes"),
                      Button(h, { variant: "ghost", size: "sm" }).children("Cancel")
                    )
                  )
                ),

              // Expandable full WCAG contrast audit table
              ...(model.showAllChecks
                ? [
                    TableContainer(h, { class: "rounded-lg border" }).children(
                      Table(h).children(
                        h.caption.class("sr-only").children("WCAG contrast ratio for every colour pair in your theme"),
                        TableHeader(h).children(
                          TableRow(h).children(
                            TableHead(h).attr("scope", "col").children("Pair"),
                            TableHead(h).attr("scope", "col").children("Needs"),
                            TableHead(h).attr("scope", "col").children("Light"),
                            TableHead(h).attr("scope", "col").children("Dark")
                          )
                        ),
                        TableBody(h).children(
                          ...Theme.checks.map((check, at) => {
                            const lightCheck = audit.filter((c) => c.mode === "light")[at]
                            const darkCheck = audit.filter((c) => c.mode === "dark")[at]
                            const cell = (entry: (typeof audit)[number] | undefined) =>
                              TableCell(h, { class: "font-mono text-xs tabular-nums whitespace-nowrap" }).children(
                                entry?.ratio === undefined ? "Non-hex" : `${entry.ratio.toFixed(1)}:1`,
                                h.span
                                  .class(cn("ml-2 font-sans text-[11px]", entry?.passes === true ? "text-success" : "font-semibold text-destructive"))
                                  .children(entry?.passes === true ? "Pass" : "Fail")
                              )
                            return TableRow(h).key(`${check.foreground}-${check.background}`).children(
                              TableCell(h, { class: "text-xs whitespace-nowrap" }).children(
                                h.span.class("inline-block first-letter:uppercase").children(words(check.foreground)),
                                h.span.class("text-muted-foreground").children(` on ${words(check.background)}`)
                              ),
                              TableCell(h, { class: "font-mono text-xs tabular-nums" }).children(`${check.needs}:1`),
                              cell(lightCheck),
                              cell(darkCheck)
                            )
                          })
                        )
                      )
                    )
                  ]
                : [])
            )
          )
        ),

        // Copyable code output section
        h.section.class("px-5 py-14 sm:px-10").attr("aria-labelledby", "export-theme").children(
          Eyebrow(h).children("// Export"),
          h.h2.attr("id", "export-theme").class(sectionTitle).children("Copy your theme"),
          h.p.class("m-0 mt-3 max-w-2xl text-[15px] text-pretty text-muted-foreground").children(
            "Copy a minimal Theme.make call to keep in TypeScript, the generated CSS variables, or the contrast test for CI."
          ),
          h.div.class("mt-6 flex flex-wrap gap-2").attr("role", "group").attr("aria-label", "Export format").children(
            h.button
              .attrs({ type: "button", "aria-pressed": model.outputTab === "ts" ? "true" : "false" })
              .class(pillButton(model.outputTab === "ts"))
              .on("click", Message.PickedOutputTab({ tab: "ts" }))
              .children("Theme.make (TS)"),
            h.button
              .attrs({ type: "button", "aria-pressed": model.outputTab === "css" ? "true" : "false" })
              .class(pillButton(model.outputTab === "css"))
              .on("click", Message.PickedOutputTab({ tab: "css" }))
              .children("themes.css (CSS)"),
            h.button
              .attrs({ type: "button", "aria-pressed": model.outputTab === "test" ? "true" : "false" })
              .class(pillButton(model.outputTab === "test"))
              .on("click", Message.PickedOutputTab({ tab: "test" }))
              .children("Contrast test")
          ),
          h.div.class("mt-4").children(
            CodeBlock(h, {
              key: `theme-output-${model.outputTab}`,
              title: outputTitle,
              code: outputCode
            })
          )
        )
      ]
    })
  }
})

Effect.runFork(Layer.launch(BrowserHost.mount(ThemeBuilder, {}, document.getElementById("app")!)))
