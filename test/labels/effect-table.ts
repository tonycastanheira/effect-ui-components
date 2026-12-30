import { Schema } from "effect"
import { Column, TableState } from "effect-table"
import { EffectTable, effectTableLabels } from "../../ui/effect-table.ts"
import { type LabelFixture, noop } from "./fixture.ts"

const Row = Schema.Struct({ id: Schema.String, name: Schema.String })
const columns = Column.fromStruct(Row)

export default {
  component: "effect-table",
  english: effectTableLabels,
  view: (h, labels) =>
    h.div.children(
      EffectTable(h, {
        rows: [{ id: "1", name: "Alpha" }, { id: "2", name: "Beta" }],
        columns,
        state: { ...TableState.initial, selection: ["1"] },
        onChange: () => noop,
        caption: "Lorem",
        rowId: (row) => row.id,
        selectable: true,
        labels
      }),
      EffectTable(h, {
        rows: [],
        columns,
        state: TableState.initial,
        onChange: () => noop,
        caption: "Ipsum",
        labels
      })
    )
} satisfies LabelFixture
