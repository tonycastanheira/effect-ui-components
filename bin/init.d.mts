export declare const defaultRegistry: string

export declare function detectCssPath(dir: string): string

export interface CliOptions {
  readonly command: string | undefined
  readonly theme: "base" | "effect"
  readonly css: string | undefined
  readonly themesCss: string | undefined
  readonly dir: string | undefined
  readonly registry: string
  readonly force: boolean
  readonly dryRun: boolean
  readonly help: boolean
}

export declare function parseArgs(argv: ReadonlyArray<string>): CliOptions

export interface InitAction {
  readonly file: string
  readonly status: "created" | "updated" | "unchanged" | "skipped"
  readonly detail: string
}

export interface InitResult {
  readonly css: string
  readonly themesCss: string
  readonly theme: "base" | "effect"
  readonly actions: ReadonlyArray<InitAction>
}

export declare function initProject(config: {
  readonly dir: string
  readonly theme?: "base" | "effect"
  readonly css?: string
  readonly themesCss?: string
  readonly registry?: string
  readonly force?: boolean
  readonly dryRun?: boolean
  readonly renderThemesCss: (theme: "base" | "effect") => string
}): InitResult
