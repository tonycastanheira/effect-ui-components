import { Effect, Schema, type Scope } from "effect"
import { TestClock } from "effect/testing"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { Column, TableState } from "effect-table"
import { describe, it } from "vitest"
import { EffectTable } from "../ui/effect-table.ts"

const Invoice = Schema.Struct({
  id: Schema.String,
  customer: Schema.String,
  amount: Schema.Number
})
type Invoice = typeof Invoice.Type

const columns = Column.fromStruct(Invoice, {
  columns: { id: { header: "Invoice" }, customer: { header: "Customer" }, amount: { header: "Amount" } }
})

const rows: ReadonlyArray<Invoice> = [
  { id: "INV-1", customer: "Beta Corp", amount: 500 },
  { id: "INV-2", customer: "Alpha Co", amount: 1200 },
  { id: "INV-3", customer: "Gamma Ltd", amount: 250 }
]

const Msg = UiSchema.TaggedEnum({ Changed: { state: TableState.TableState } })

const Harness = Html.component({
  name: "EffectTableHarness",
  model: Schema.Struct({ table: TableState.TableState }),
  message: Msg
}).make({
  init: () => ({ table: TableState.initial }),
  update: { Changed: ($, { state }) => $.set({ table: state }) },
  view: (h, model) =>
    EffectTable(h, {
      rows,
      columns,
      state: model.table,
      onChange: (state) => Msg.Changed({ state }),
      caption: "Invoices",
      rowId: (row) => row.id,
      selectable: true,
      labels: { selectRow: (row) => `Select ${row.customer}` }
    })
})

const run = (effect: Effect.Effect<void, unknown, Scope.Scope | TestHost.TestHost | TestClock.TestClock>) =>
  Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.provide(TestClock.layer())))

describe("EffectTable", () => {
  it("renders rows, sorts by column, filters via search, and tracks selection", () =>
    run(
      Effect.gen(function* () {
        const p = yield* HtmlPlay.make(Harness, {})
        yield* p.expect(HtmlLocator.role("status")).toHaveText("1 to 3 of 3")
        yield* p.expect(HtmlLocator.role("row")).toHaveCount(4)

        // Sort by Customer ascending -> header marks aria-sort="ascending"
        yield* p.click(HtmlLocator.role("button", { name: "Customer" }))
        yield* p.expect(Locator.and(HtmlLocator.role("columnheader", { name: "Customer" }), Locator.attr("aria-sort", "ascending"))).toExist()

        // Select a row -> status announces selected count
        yield* p.click(HtmlLocator.role("checkbox", { name: "Select Alpha Co" }))
        yield* p.expect(HtmlLocator.role("status")).toHaveText("1 to 3 of 3, 1 selected")

        // Search narrows results and shows empty state when nothing matches
        yield* p.type(HtmlLocator.role("searchbox", { name: "Search" }), "zzzz")
        yield* p.expect(HtmlLocator.role("status")).toHaveText("0 rows, 1 selected")
        yield* p.expect(Locator.text("No rows match.")).toExist()
      })
    ))
})
