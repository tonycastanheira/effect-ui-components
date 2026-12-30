import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Checkbox, CheckboxGroup } from "effect/ui/kit"
import type { Column, TableState } from "effect-table"
import { DataTable as HeadlessDataTable } from "effect-table/effect-ui"
import { cn } from "#lib/cn"
import { CheckboxIndicator, CheckboxRoot } from "#ui/checkbox"
import { Input } from "#ui/input"
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "#ui/pagination"
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow, TableSortButton } from "#ui/table"

const ariaSort = { asc: "ascending", desc: "descending" } as const

/** The words `EffectTable` shows and reads out. Pass your own to translate or name your rows. */
export interface EffectTableLabels<Row> {
  readonly search: string
  readonly searchPlaceholder: string
  readonly empty: string
  readonly previous: string
  readonly next: string
  /** The name of the pager landmark, given the table's caption so two tables on one page have distinct landmarks. */
  readonly pagination: (caption: string) => string
  readonly selectPage: string
  readonly selectRow: (row: Row) => string
  /** The status line under the table, such as "1 to 10 of 500". */
  readonly range: (page: { readonly from: number; readonly to: number; readonly rowCount: number }) => string
  readonly page: (page: { readonly pageIndex: number; readonly pageCount: number }) => string
  readonly selected: (count: number) => string
}

/** The English labels `EffectTable` starts with. */
export const effectTableLabels: EffectTableLabels<unknown> = {
  search: "Search",
  searchPlaceholder: "Search",
  empty: "No rows match.",
  previous: "Previous",
  next: "Next",
  pagination: (caption) => `${caption}, pages`,
  selectPage: "Select all rows on this page",
  selectRow: () => "Select row",
  range: ({ from, rowCount, to }) => (rowCount === 0 ? "0 rows" : `${from} to ${to} of ${rowCount}`),
  page: ({ pageCount, pageIndex }) => `Page ${pageIndex + 1} of ${pageCount}`,
  selected: (count) => `${count} selected`
}

const textOf = (value: unknown, locale?: string): string =>
  value === undefined || value === null ? "" : value instanceof Date ? value.toLocaleDateString(locale) : String(value)

/**
 * A client-side data table powered by `effect-table`: search, multi-column
 * sorting, pagination and optional row selection, styled with our `Table`,
 * `Checkbox`, `Input` and `Pagination` components.
 *
 * Keep `state` in your model (start from `TableState.initial`) and store what
 * `onChange` returns. Define columns from a Schema with `Column.fromStruct` or
 * `Column.make` from `effect-table`.
 *
 * ```ts
 * EffectTable(h, {
 *   rows: invoices,
 *   columns: Column.fromStruct(Invoice),
 *   state: model.table,
 *   onChange: (state) => Msg.ChangedTable({ state }),
 *   caption: "Invoices"
 * })
 * ```
 */
export const EffectTable = <Row, Msg>(
  h: Html.H<Msg>,
  options: {
    /** The full list of rows in memory; `effect-table` sorts, filters and pages them. */
    readonly rows: ReadonlyArray<Row>
    /** Columns created with `Column.fromStruct` or `Column.make` from `effect-table`. */
    readonly columns: ReadonlyArray<Column.Column<Row>>
    /** The current `TableState` from `effect-table` (start from `TableState.initial`). */
    readonly state: TableState.TableState
    /** Called with the next `TableState` whenever search, sort, page or selection changes. */
    readonly onChange: (state: TableState.TableState) => Msg
    /** Names the table in a screen-reader `<caption>`. */
    readonly caption: string
    /** Returns a stable id for each row. Required when `selectable` is true. */
    readonly rowId?: ((row: Row) => string) | undefined
    /** Adds checkboxes to select individual rows or every row on the page. Requires `rowId`. */
    readonly selectable?: boolean | undefined
    /** Shows the search field above the table. On by default. */
    readonly search?: boolean | undefined
    /** Custom renderer for a cell. Falls back to the column's formatted value when omitted. */
    readonly cell?: ((cell: { readonly row: Row; readonly column: Column.Column<Row> }) => View.Children<Msg, never>[number]) | undefined
    /** BCP 47 locale tag used to format `Date` values when no custom `cell` renderer is given. */
    readonly locale?: string | undefined
    /** Words the table shows and announces, for another language. Any left out stay English. */
    readonly labels?: Partial<EffectTableLabels<Row>> | undefined
    readonly class?: string | undefined
  }
) => {
  const labels: EffectTableLabels<Row> = { ...effectTableLabels, ...options.labels }
  const { rowId } = options
  const selectable = options.selectable === true && rowId !== undefined
  return HeadlessDataTable({
    rows: options.rows,
    columns: options.columns,
    state: options.state,
    onChange: options.onChange,
    ...(rowId === undefined ? {} : { rowId }),
    view: (table) => {
      const width = table.columns.length + (selectable ? 1 : 0)
      const grid = (selectAll: View.Children<Msg, never>[number], selectRow: (row: Row) => View.Children<Msg, never>[number]) =>
        Table(h).children(
          h.caption.class("sr-only").children(options.caption),
          TableHeader(h).children(
            TableRow(h).children(
              selectable && TableHead(h, { class: "w-10" }).children(selectAll),
              ...table.columns.map((column) => {
                const direction = table.sortOf(column.id)
                const head = table.columnHeader({
                  element: TableHead(h, { class: column.kind === "number" ? "text-right" : undefined }).key(column.id),
                  column: column.id
                })
                return column.sortable
                  ? head.children(
                    table.sortButton({
                      element: TableSortButton(h, { direction: direction === undefined ? "none" : ariaSort[direction] }),
                      column: column.id
                    }).children(column.header)
                  )
                  : head.children(column.header)
              })
            )
          ),
          TableBody(h).children(
            ...table.visible.map((row, index) =>
              table.row({ element: TableRow(h).key(rowId?.(row) ?? String(index)), row }).children(
                selectable && TableCell(h).children(selectRow(row)),
                ...table.columns.map((column) =>
                  TableCell(h, { class: column.kind === "number" ? "text-right tabular-nums" : undefined })
                    .key(column.id)
                    .children(options.cell?.({ row, column }) ?? textOf(column.value(row), options.locale))
                )
              )
            ),
            table.visible.length === 0 &&
              TableRow(h).children(
                TableCell(h, { class: "h-24 text-center text-muted-foreground" }).attr("colspan", String(width)).children(labels.empty)
              )
          )
        )
      return h.div.class(cn("flex flex-col gap-3", options.class)).children(
        options.search !== false &&
          Input(h, table.search()).class("max-w-sm").attrs({
            type: "search",
            "aria-label": labels.search,
            placeholder: labels.searchPlaceholder
          }),
        selectable
          ? CheckboxGroup(h, {
            key: "rows",
            ...table.checkboxGroup(),
            view: (group) =>
              group.root(TableContainer(h, { class: "rounded-md border" })).children(
                grid(
                  Checkbox(h, {
                    key: "all",
                    props: { parent: true },
                    view: (checkbox) =>
                      CheckboxRoot(h, checkbox).attr("aria-label", labels.selectPage).children(CheckboxIndicator(h, checkbox))
                  }),
                  (row) =>
                    Checkbox(h, {
                      key: rowId(row),
                      props: { value: rowId(row) },
                      view: (checkbox) =>
                        CheckboxRoot(h, checkbox).attr("aria-label", labels.selectRow(row)).children(CheckboxIndicator(h, checkbox))
                    })
                )
              )
          })
          : TableContainer(h, { class: "rounded-md border" }).children(grid(false, () => false)),
        h.div.class("flex flex-wrap items-center gap-3").children(
          h.p.attr("role", "status").class("m-0 text-[13px] text-muted-foreground").children(
            labels.range(table.page),
            selectable && options.state.selection.length > 0 && `, ${labels.selected(options.state.selection.length)}`
          ),
          Pagination(h, { label: labels.pagination(options.caption), class: "ml-auto" }).children(
            PaginationContent(h).children(
              PaginationItem(h).children(
                table.previousPage({ element: PaginationPrevious(h, { variant: "outline", size: "sm" }) }).children(labels.previous)
              ),
              PaginationItem(h, { class: "px-1 text-[13px] tabular-nums text-muted-foreground" }).children(labels.page(table.page)),
              PaginationItem(h).children(
                table.nextPage({ element: PaginationNext(h, { variant: "outline", size: "sm" }) }).children(labels.next)
              )
            )
          )
        )
      )
    }
  })
}
