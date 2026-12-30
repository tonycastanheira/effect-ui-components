---
name: effect-ui-components
description: Build Effect UI (`effect/ui`) web apps, Schema-checked WCAG themes, styled components, data tables, and AG-UI agent interfaces with effect-ui-components.
---

# Effect UI Components

Use `effect-ui-components` when building a web application on **Effect 4** and **Effect UI** (`effect/ui`, `effect/ui/html`, `effect/ui/kit`, `effect/ai`). It is **not** for React, Vue, or Svelte.

## Setup (one command)

```bash
bun add effect@~4.2.1 effect-ui-components tailwindcss
bunx effect-ui-components init
```

`init` configures `components.json` with the `@effect-ui-components` registry, adds `#ui/*` and `#lib/*` subpath imports to `package.json`, writes `themes.css`, and wires up Tailwind CSS 4 imports (`@import "tailwindcss";`, `@import "effect-ui-components/tailwind.css";`, `@import "./themes.css";`).

## Adding components

Components install into your project as source via the shadcn CLI (dependencies come automatically):

```bash
bunx shadcn@latest add @effect-ui-components/button @effect-ui-components/dialog
```

Import components using `#ui/<name>` and `cn` from `#lib/cn`:

```ts
import { Button } from "#ui/button"
import { cn } from "#lib/cn"
```

## Effect UI conventions (not JSX)

- Components take `h` (Effect UI's HTML builder), never React JSX.
- Pass attributes with `.attr(...)` / `.attrs(...)`, children with `.children(...)`, and styling via `class` (not `className`).
- Events return typed `UiSchema` messages handled in `update` (e.g., `onPress: Msg.Saved()`), not imperative `onClick` callbacks.
- Multi-part kit primitives (`Dialog`, `Field`, `Menu`, `Popover`, `Select`, `Tabs`, `Tooltip`) are called from `effect/ui/kit` and styled with part helpers from `#ui/<name>`.
- Every component exposes a `labels` option for i18n and formats numbers/dates via `locale`.

## Themes & WCAG contrast checking

Define themes as validated Schemas and fail CI if any pair drops below WCAG AA (`4.5:1` for text, `3:1` for focus rings, status, charts, and field borders):

```ts
import { Theme } from "effect-ui-components"

export const appTheme = Theme.make({
  name: "acme",
  from: Theme.base, // or Theme.effect for monochrome
  light: { brand: "#6d28d9", ring: "#6d28d9" },
  dark: { brand: "#c4b5fd", ring: "#c4b5fd" },
  shape: { radius: "8px", spacing: Theme.density.comfortable }
})

export const css = Theme.toCss({ theme: appTheme, isDefault: true })
// In tests:
expect(Theme.audit(appTheme).filter((c) => !c.passes)).toEqual([])
```

## Agent & AG-UI apps

Fold `effect/ai` AG-UI events into a single Schema value with `Run.apply`, and bridge tool approvals on the server with `Bridge`:

```ts
import { Bridge, Run } from "effect-ui-components"
// Client update: const next = Run.apply(model.run, event)
// Components: @effect-ui-components/message-list, chat-message, chat-composer,
//             markdown, tool-call, approval-request, reasoning, plan, sources
```

## Tables

- Server-driven tables (search, filters, sorting, pagination, bulk actions): `@effect-ui-components/data-table`
- Client-side Schema tables powered by `effect-table`: `@effect-ui-components/effect-table`

## Live docs for AI assistants

- Site map: `https://tonycastanheira.github.io/effect-ui-components/llms.txt`
- Full docs in one file: `https://tonycastanheira.github.io/effect-ui-components/llms-full.txt`
- Individual component Markdown: `https://tonycastanheira.github.io/effect-ui-components/components/<name>.md`
- Interactive Theme Builder: `https://tonycastanheira.github.io/effect-ui-components/themes.html`
