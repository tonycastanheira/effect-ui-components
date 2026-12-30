import type { Doc } from "../doc.ts"

export default {
  whenToUse: [
    "A client-side data table whose rows are already in memory, with columns derived directly from an Effect `Schema` via `effect-table`.",
    "Tables that need instant search, sorting, pagination and row selection without writing your own sort or filter logic.",
    "A starting point you own and extend with `effect-table`'s faceting, column pinning, grouping, expanding rows or inline editing."
  ],
  whenNotToUse: [
    { text: "A large dataset where the server performs sorting, filtering, search and pagination.", instead: "data-table" },
    { text: "A small static table that needs no search, sorting or pagination.", instead: "table" },
    { text: "Tens of thousands of rows scrolled continuously in one viewport.", instead: "virtual-grid" }
  ],
  usage: `
import { Schema } from "effect"
import { Column, TableState } from "effect-table"
import { EffectTable } from "#ui/effect-table"

const Invoice = Schema.Struct({
  id: Schema.String,
  customer: Schema.String,
  status: Schema.Literals(["Draft", "Sent", "Paid"]),
  amount: Schema.Number
})

const columns = Column.fromStruct(Invoice, {
  columns: { id: { header: "Invoice" }, amount: { header: "Amount" } }
})

// In the model: \`table: TableState.TableState\` (start from \`TableState.initial\`).
EffectTable(h, {
  rows: invoices,
  columns,
  state: model.table,
  onChange: (state) => Msg.ChangedTable({ state }),
  caption: "Invoices",
  rowId: (row) => row.id,
  selectable: true
})`,
  keyboard: [
    { keys: ["Tab"], action: "Moves through the search input, sortable column headers, row checkboxes (when selectable), and pagination buttons." },
    { keys: ["Enter", "Space"], action: "On a sortable header, toggles ascending, descending and unsorted. On a checkbox, toggles selection." }
  ],
  accessibility: [
    "Renders a semantic HTML `<table>` with a screen-reader `<caption>` named by `caption`, so cells announce their column header.",
    "Sortable headers set `aria-sort` (`ascending`, `descending`, or `none`) through `effect-table`'s `columnHeader` and `sortButton` parts.",
    "A polite `role=\"status\"` region beneath the table announces the visible row range and selection count after search or filter changes.",
    "Row selection uses `effect/ui/kit`'s `CheckboxGroup` with a tri-state parent checkbox for the current page, and names each checkbox via `labels.selectRow`."
  ],
  motion: "Buttons and inputs follow the theme's fast transition duration and stop immediately under `prefers-reduced-motion: reduce`.",
  responsive: "The table sits inside `TableContainer`, scrolling horizontally on narrow screens while the status count and pagination wrap cleanly below.",
  aiNotes: [
    "Install adds `effect-table` automatically. Keep `TableState.TableState` in your Effect UI model, initialized to `TableState.initial`.",
    "Define `columns` outside `view` (e.g., module scope) so `Column.fromStruct` isn't recreated on every render.",
    "Pass `rowId` whenever `selectable` is true, and provide `labels.selectRow` so screen readers hear a meaningful row name.",
    "Because the file is copied into your project, extend `view` directly with `effect-table`'s column visibility, filters, pinning or editing bindings whenever you need more."
  ],
  related: ["data-table", "table", "pagination", "checkbox", "input"]
} satisfies Doc
