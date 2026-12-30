import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Column, TableState } from "effect-table"
import { Badge } from "#ui/badge"
import { EffectTable } from "#ui/effect-table"

export const meta = {
  title: "Invoices with Schema columns",
  about: "Columns derived from an Effect Schema with search, sorting, pagination and row selection powered by effect-table."
}

const Invoice = Schema.Struct({
  id: Schema.String,
  customer: Schema.String,
  status: Schema.Literals(["Paid", "Sent", "Draft"]),
  amount: Schema.Number
})
type Invoice = typeof Invoice.Type

const columns = Column.fromStruct(Invoice, {
  columns: {
    id: { header: "Invoice" },
    customer: { header: "Customer" },
    status: { header: "Status" },
    amount: { header: "Amount" }
  }
})

const invoices: ReadonlyArray<Invoice> = [
  { id: "INV-1042", customer: "Northwind Health", status: "Paid", amount: 4200 },
  { id: "INV-1043", customer: "Redwood Labs", status: "Sent", amount: 1850 },
  { id: "INV-1044", customer: "Harbour Grid", status: "Draft", amount: 960 },
  { id: "INV-1045", customer: "Meridian Bio", status: "Paid", amount: 7400 },
  { id: "INV-1046", customer: "Kestrel Systems", status: "Sent", amount: 3120 }
]

const Msg = UiSchema.TaggedEnum({ Changed: { state: TableState.TableState } })

const InvoicesDemo = Html.component({
  name: "EffectTableInvoicesExample",
  model: Schema.Struct({ table: TableState.TableState }),
  message: Msg
}).make({
  init: () => ({ table: TableState.initial }),
  update: { Changed: ($, { state }) => $.set({ table: state }) },
  view: (h, model) =>
    EffectTable(h, {
      rows: invoices,
      columns,
      state: model.table,
      onChange: (state) => Msg.Changed({ state }),
      caption: "Recent invoices",
      rowId: (row) => row.id,
      selectable: true,
      labels: { selectRow: (row) => `Select ${row.id} for ${row.customer}` },
      cell: ({ column, row }) =>
        column.id === "status"
          ? Badge(h, { variant: row.status === "Paid" ? "brand" : row.status === "Sent" ? "secondary" : "outline" }).children(row.status)
          : column.id === "amount"
          ? `$${row.amount.toLocaleString("en-US")}`
          : String(column.value(row))
    })
})

export default <M>(h: Html.H<M>) => InvoicesDemo(h, { key: "effect-table-invoices" })
