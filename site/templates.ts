// The Starter Templates page: three complete, interactive screens built from
// our components, each with a live preview, one-command shadcn install, and
// copyable TypeScript source.
import { Effect, Layer, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { Column, TableState } from "effect-table"
import { AgentStatus } from "#ui/agent-status"
import { AreaChart } from "#ui/area-chart"
import { Badge } from "#ui/badge"
import { Button } from "#ui/button"
import { CodeBlock } from "#ui/code-block"
import { CopyButton } from "#ui/copy-button"
import { EffectTable } from "#ui/effect-table"
import { Input } from "#ui/input"
import { MembersList } from "#ui/members-list"
import { PageHeader } from "#ui/page-header"
import { Plan } from "#ui/plan"
import { SettingsSection } from "#ui/settings-section"
import { StatCard } from "#ui/stat-card"
import { cn } from "#lib/cn"
import { Chat } from "./chat.ts"
import { Eyebrow, page, sectionTitle } from "./shell.ts"
import { installCommand, type TemplateId, templates } from "./templates-data.ts"

const Invoice = Schema.Struct({
  id: Schema.String,
  customer: Schema.String,
  status: Schema.Literals(["Paid", "Sent", "Draft"]),
  amount: Schema.Number
})
type Invoice = typeof Invoice.Type

const invoiceColumns = Column.fromStruct(Invoice, {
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

const MemberSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
  role: Schema.String,
  invited: Schema.optionalKey(Schema.Boolean)
})

const Model = Schema.Struct({
  active: Schema.Literals(["dashboard", "agent", "settings"]),
  table: TableState.TableState,
  workspace: Schema.String,
  savedNote: Schema.String,
  members: Schema.Array(MemberSchema)
})

const Msg = UiSchema.TaggedEnum({
  PickedTemplate: { id: Schema.Literals(["dashboard", "agent", "settings"]) },
  ChangedTable: { state: TableState.TableState },
  NamedWorkspace: { value: Schema.String },
  SavedWorkspace: {},
  ChangedRole: { id: Schema.String, role: Schema.String },
  RemovedMember: { id: Schema.String }
})

const tabClass = (active: boolean) =>
  cn(
    "inline-flex h-9 items-center justify-center rounded-md border px-3.5 text-[13px] font-medium transition-colors",
    active ? "border-foreground bg-foreground text-background" : "bg-card text-foreground hover:bg-accent"
  )

const TemplatesPage = Html.component({
  name: "TemplatesPage",
  model: Model,
  message: Msg
}).make({
  init: () => ({
    active: "dashboard" as TemplateId,
    table: TableState.initial,
    workspace: "Acme Studio",
    savedNote: "",
    members: [
      { id: "1", name: "Ada Lee", email: "ada@acme.dev", role: "owner" },
      { id: "2", name: "Sam Patel", email: "sam@acme.dev", role: "editor" },
      { id: "3", name: "Joao Silva", email: "joao@acme.dev", role: "viewer", invited: true }
    ]
  }),
  update: {
    PickedTemplate: ($, { id }) => $.set({ ...$.model, active: id }),
    ChangedTable: ($, { state }) => $.set({ ...$.model, table: state }),
    NamedWorkspace: ($, { value }) => $.set({ ...$.model, workspace: value, savedNote: "" }),
    SavedWorkspace: ($) => $.set({ ...$.model, savedNote: `Saved "${$.model.workspace}"` }),
    ChangedRole: ($, { id, role }) =>
      $.set({ ...$.model, members: $.model.members.map((m) => (m.id === id ? { ...m, role } : m)) }),
    RemovedMember: ($, { id }) =>
      $.set({ ...$.model, members: $.model.members.filter((m) => m.id !== id) })
  },
  view: (h, model) => {
    const current = templates.find((t) => t.id === model.active) ?? templates[0]!
    const command = installCommand(current)

    const preview =
      model.active === "dashboard"
        ? h.div.class("grid gap-6").children(
            PageHeader(h, {
              level: 2,
              title: "Revenue overview",
              description: "Monthly recurring revenue and recent invoices, live with search and sorting.",
              actions: Button(h, { variant: "brand", size: "sm" }).children("New invoice")
            }),
            h.div.class("grid gap-4 sm:grid-cols-3").children(
              StatCard(h, { label: "MRR", value: "$48,200", change: "+12.4%", trend: "up", period: "vs last month" }),
              StatCard(h, { label: "Active teams", value: "312", change: "+18", trend: "up", period: "this week" }),
              StatCard(h, { label: "Churn", value: "0.8%", change: "-0.3%", trend: "down", good: "down", period: "vs last month" })
            ),
            AreaChart(h, {
              title: "Monthly revenue",
              summary: "Pro plans drove most of Q2 growth while Starter stayed steady.",
              stacked: true,
              series: [
                { key: "pro", label: "Pro" },
                { key: "starter", label: "Starter" }
              ],
              data: [
                { label: "Jan", values: { pro: 18000, starter: 9200 } },
                { label: "Feb", values: { pro: 22400, starter: 9800 } },
                { label: "Mar", values: { pro: 27900, starter: 10400 } },
                { label: "Apr", values: { pro: 36800, starter: 11400 } }
              ]
            }),
            EffectTable(h, {
              rows: invoices,
              columns: invoiceColumns,
              state: model.table,
              onChange: (state) => Msg.ChangedTable({ state }),
              caption: "Dashboard invoices",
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
          )
        : model.active === "agent"
        ? h.div.class("grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start").children(
            Chat(h, { key: "template-agent-chat" }),
            h.div.class("grid gap-4").children(
              h.div.class("grid gap-2 rounded-lg border bg-card p-4").children(
                h.span.class("font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase").children("Run states"),
                h.div.class("flex flex-wrap gap-2").children(
                  AgentStatus(h, { state: "working", label: "Streaming" }),
                  AgentStatus(h, { state: "waiting", label: "Approval" }),
                  AgentStatus(h, { state: "done", label: "Complete" })
                )
              ),
              Plan(h, {
                title: "Agent plan",
                tasks: [
                  { id: "1", label: "Inspect registry items", state: "done" },
                  { id: "2", label: "Run WCAG contrast audit", state: "working" },
                  { id: "3", label: "Request publish approval", state: "pending" }
                ]
              })
            )
          )
        : h.div.class("grid gap-6").children(
            PageHeader(h, {
              level: 2,
              title: "Workspace settings",
              description: "Edit workspace details and manage team roles."
            }),
            SettingsSection(h, {
              id: "template-general",
              headingLevel: 3,
              title: "General",
              description: "Shown across dashboards, invites and billing receipts.",
              children: h.label.class("grid gap-1.5 text-xs font-medium").children(
                "Workspace name",
                Input(h, { props: { value: model.workspace }, onUpdate: ({ value }) => Msg.NamedWorkspace({ value }) })
              ),
              footer: h.div.class("flex items-center gap-3").children(
                model.savedNote.length > 0
                  ? h.span.attr("role", "status").class("text-xs text-success").children(model.savedNote)
                  : "",
                Button(h, { variant: "brand", size: "sm", onPress: Msg.SavedWorkspace() }).children("Save changes")
              )
            }),
            SettingsSection(h, {
              id: "template-team",
              headingLevel: 3,
              title: "Team members",
              description: "Change roles or remove invited members below.",
              children: MembersList(h, {
                label: "Workspace members",
                you: "1",
                members: model.members,
                roles: [
                  { value: "owner", label: "Owner" },
                  { value: "editor", label: "Editor" },
                  { value: "viewer", label: "Viewer" }
                ],
                onRole: ({ id, role }) => Msg.ChangedRole({ id, role }),
                onRemove: (id) => Msg.RemovedMember({ id })
              })
            })
          )

    return page(h, {
      page: "templates",
      content: [
        h.section.class("relative border-b px-5 pt-16 pb-12 sm:px-10 lg:pt-20").children(
          h.div.class("grid-lines pointer-events-none absolute inset-0").attr("aria-hidden", "true"),
          h.div.class("relative").children(
            Eyebrow(h).children("// Starter templates"),
            h.h1.class("m-0 mt-4 max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-[48px] sm:leading-[1.1]").children(
              "Whole screens, ready to copy"
            ),
            h.p.class("m-0 mt-5 max-w-2xl text-lg text-pretty text-muted-foreground").children(
              "Full product screens assembled from Effect UI Components: install every piece in one command, then copy the screen into your app."
            ),
            h.div.class("mt-8 flex flex-wrap gap-2").attr("role", "group").attr("aria-label", "Templates").children(
              ...templates.map((template) =>
                h.button
                  .key(template.id)
                  .attrs({ type: "button", "aria-pressed": model.active === template.id ? "true" : "false" })
                  .class(tabClass(model.active === template.id))
                  .on("click", Msg.PickedTemplate({ id: template.id }))
                  .children(template.title)
              )
            )
          )
        ),

        h.section.class("border-b px-5 py-12 sm:px-10").attr("aria-labelledby", "template-preview").children(
          h.div.class("flex flex-wrap items-end justify-between gap-4").children(
            h.div.class("grid gap-2").children(
              Eyebrow(h).children(`// ${current.components.length} components`),
              h.h2.attr("id", "template-preview").class("m-0 text-2xl font-semibold tracking-tight").children(current.title),
              h.p.class("m-0 max-w-2xl text-[15px] text-pretty text-muted-foreground").children(current.summary)
            )
          ),
          h.div.class("mt-6 flex items-center rounded-lg border bg-card").children(
            h.span.class("border-r px-3 py-2.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase").children("sh"),
            h.code.attr("tabindex", "0").class("min-w-0 flex-1 overflow-x-auto px-3 font-mono text-xs whitespace-nowrap").children(command),
            h.span.class("mr-1.5").children(
              CopyButton(h, {
                key: `copy-template-${current.id}`,
                props: { text: command, label: `Copy install command for ${current.title}`, size: "icon-sm", variant: "ghost" }
              })
            )
          ),
          h.div.class("mt-8 rounded-xl border bg-background p-5 sm:p-8").children(preview)
        ),

        h.section.class("px-5 py-14 sm:px-10").attr("aria-labelledby", "template-source").children(
          Eyebrow(h).children("// Source"),
          h.h2.attr("id", "template-source").class(sectionTitle).children(`Copy ${current.fileName}`),
          h.div.class("mt-6").children(
            CodeBlock(h, {
              key: `template-code-${current.id}`,
              title: current.fileName,
              code: current.code
            })
          )
        )
      ]
    })
  }
})

Effect.runFork(Layer.launch(BrowserHost.mount(TemplatesPage, {}, document.getElementById("app")!)))
