---
description: Add Effect UI Components' theme, its Tailwind tokens and its component registry to an Effect UI project.
---

# Installation

Effect UI Components comes in two parts. The `effect-ui-components` package holds the themes, `Run` and the Tailwind stylesheet. The components are not in the package: the shadcn CLI copies each one into your project as source, from Effect UI Components' registry.

## What you need

- **Effect**, as a peer dependency: `effect` `~4.2.1`. Effect UI is part of it, as `effect/ui`, `effect/ui/html` and `effect/ui/kit`. Effect UI's APIs are still marked unstable, so Effect UI Components follows one minor of `effect` at a time.
- **Tailwind CSS 4**, an optional peer dependency. The components are styled with Tailwind classes, so you need it for them. A theme on its own, written with `Theme.toCss`, is plain CSS and works without it.
- **TypeScript.** The components are `.ts` files.

```bash
bun add effect@~4.2.1 effect-ui-components tailwindcss
bunx effect-ui-components init
```

`init` sets up `components.json` with the `@effect-ui-components` registry, adds `#ui/*` and `#lib/*` imports to `package.json`, writes `themes.css`, and adds the stylesheet imports. Pass `--theme effect` to default to the monochrome theme, or `--dry-run` to preview changes. The sections below explain each file if you prefer to configure it by hand.

## The stylesheet

Import Tailwind, then Effect UI Components' tokens, then your themes:

```css app.css
@import "tailwindcss";
@import "effect-ui-components/tailwind.css";
@import "./themes.css";
```

`effect-ui-components/tailwind.css` names every colour role as a Tailwind colour, with the radii, the shadows, the motion and a `dark:` variant. It also sets a few defaults every component relies on, such as the focus outline in the ring colour and no motion for people who ask for reduced motion.

`themes.css` holds the values, and `Theme.toCss` writes it. A short script is enough:

```ts scripts/themes.ts
import { writeFileSync } from "node:fs"
import { Theme } from "effect-ui-components"

writeFileSync(
  "themes.css",
  [Theme.toCss({ theme: Theme.base, isDefault: true }), Theme.toCss({ theme: Theme.effect })].join("\n")
)
```

```bash
bun scripts/themes.ts
```

Run it again whenever a theme changes. If your themes add custom tokens, add the output of `Theme.toTailwindCss({ themes })` to the same file, so Tailwind has a class for each. [Themes](themes.html) covers making your own.

## Light, dark and which theme

`Theme.toCss` writes one block for light and one for dark, keyed on two things on the root element:

- `data-theme="<name>"` picks a theme, such as `<html data-theme="effect">`. The theme written with `isDefault: true` also applies when no `data-theme` is set.
- the `dark` class turns on dark mode. Tailwind's `dark:` variant, from `effect-ui-components/tailwind.css`, follows the same class.

Effect UI Components doesn't follow the system setting by itself. To do that, set the class from the browser's preference:

```ts
const dark = window.matchMedia("(prefers-color-scheme: dark)").matches
document.documentElement.classList.toggle("dark", dark)
```

## The registry

The shadcn CLI reads `components.json` at your project's root. Name Effect UI Components' registry there, and tell the CLI where components and `cn` go:

```json components.json
{
  "style": "base-nova",
  "tailwind": { "css": "app.css", "baseColor": "neutral" },
  "aliases": { "components": "#ui", "ui": "#ui", "lib": "#lib", "utils": "#lib/cn" },
  "registries": {
    "@effect-ui-components": "https://tonycastanheira.github.io/effect-ui-components/r/{name}.json"
  }
}
```

This is the file the install check writes. `tailwind.css` names your stylesheet.

Then add a component by name:

```bash
bunx shadcn@latest add @effect-ui-components/dialog
```

The CLI writes `ui/dialog.ts`, and also the components it imports, here `ui/icon.ts` and `lib/cn.ts`. It installs the npm packages they import, such as `lucide` for icons and `tailwind-merge` for `cn`.

A few components need more. The agent pieces, such as `tool-call` and `approval-request`, import `effect-ui-components` for `Run`. `rich-text-editor` brings Tiptap, `pdf-viewer` brings `pdfjs-dist` and `video-player` brings `hls.js`. The CLI adds these for you.

### Staying on one release

The address above will follow the latest release. To stay on one, name its tag instead, such as:

```text
https://raw.githubusercontent.com/tonycastanheira/effect-ui-components/v0.1.0/public/r/{name}.json
```

A component then changes only when you move the tag. Either way, a component you have added is your code from then on: a new release changes nothing in your project until you add it again.

## The imports a project needs

The components import each other as `#ui/<name>` and `cn` as `#lib/cn`. These are Node subpath imports, so your `package.json` maps them to the folders the CLI writes to:

```json package.json
{
  "type": "module",
  "imports": {
    "#ui/*": "./ui/*.ts",
    "#lib/*": "./lib/*.ts"
  }
}
```

No `paths` in `tsconfig.json` are needed. The install check type checks a new project with these compiler options, which are a good place to start:

```json tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "noEmit": true,
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true
  }
}
```

Your own code imports components the same way:

```ts
import { Button } from "#ui/button"
import { cn } from "#lib/cn"
```

## Next

[Your first app](first-app.html) puts a button, a field and a dialog on a themed page.
