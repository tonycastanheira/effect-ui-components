// Metadata, registry dependencies and copyable starter source for each full-screen template.

export type TemplateId = "dashboard" | "agent" | "settings"

export interface StarterTemplate {
  readonly id: TemplateId
  readonly title: string
  readonly summary: string
  readonly fileName: string
  readonly components: ReadonlyArray<string>
  readonly code: string
}

export const installCommand = (template: StarterTemplate): string =>
  `bunx shadcn@latest add ${template.components.map((name) => `@effect-ui-components/${name}`).join(" ")}`

export const templates: ReadonlyArray<StarterTemplate> = [
  {
    id: "dashboard",
    title: "SaaS Analytics Dashboard",
    summary: "KPI stat cards, a stacked area chart with a built-in data table, and a client-side Schema table powered by effect-table.",
    fileName: "Dashboard.ts",
    components: ["page-header", "stat-card", "area-chart", "effect-table", "badge", "button"],
    code: `import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Column, TableState } from "effect-table"
import { AreaChart } from "#ui/area-chart"
import { Badge } from "#ui/badge"
import { Button } from "#ui/button"
import { EffectTable } from "#ui/effect-table"
import { PageHeader } from "#ui/page-header"
import { StatCard } from "#ui/stat-card"

const Invoice = Schema.Struct({
  id: Schema.String,
  customer: Schema.String,
  status: Schema.Literals(["Paid", "Sent", "Draft"]),
  amount: Schema.Number
})

const columns = Column.fromStruct(Invoice, {
  columns: { id: { header: "Invoice" }, customer: { header: "Customer" }, status: { header: "Status" }, amount: { header: "Amount" } }
})

const Msg = UiSchema.TaggedEnum({ ChangedTable: { state: TableState.TableState } })

export const Dashboard = Html.component({
  name: "Dashboard",
  model: Schema.Struct({ table: TableState.TableState }),
  message: Msg
}).make({
  init: () => ({ table: TableState.initial }),
  update: { ChangedTable: ($, { state }) => $.set({ table: state }) },
  view: (h, model) =>
    h.div.class("grid gap-6").children(
      PageHeader(h, {
        title: "Revenue overview",
        description: "Monthly recurring revenue and recent invoices.",
        actions: Button(h, { variant: "brand" }).children("New invoice")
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
        series: [{ key: "pro", label: "Pro" }, { key: "starter", label: "Starter" }],
        data: [
          { label: "Jan", values: { pro: 18000, starter: 9200 } },
          { label: "Feb", values: { pro: 22400, starter: 9800 } },
          { label: "Mar", values: { pro: 27900, starter: 10400 } },
          { label: "Apr", values: { pro: 36800, starter: 11400 } }
        ]
      }),
      EffectTable(h, {
        rows: [
          { id: "INV-1042", customer: "Northwind Health", status: "Paid", amount: 4200 },
          { id: "INV-1043", customer: "Redwood Labs", status: "Sent", amount: 1850 },
          { id: "INV-1044", customer: "Harbour Grid", status: "Draft", amount: 960 }
        ],
        columns,
        state: model.table,
        onChange: (state) => Msg.ChangedTable({ state }),
        caption: "Recent invoices",
        rowId: (row) => row.id,
        selectable: true,
        cell: ({ column, row }) =>
          column.id === "status"
            ? Badge(h, { variant: row.status === "Paid" ? "brand" : "secondary" }).children(row.status)
            : String(column.value(row))
      })
    )
})`
  },
  {
    id: "agent",
    title: "AI Agent Workspace (AG-UI)",
    summary: "Streaming conversation driven by Run.apply, with folded reasoning, tool calls, tool approvals, live plan checklist and accessible announcements.",
    fileName: "AgentWorkspace.ts",
    components: [
      "agent-status",
      "approval-request",
      "chat-announcer",
      "chat-composer",
      "chat-message",
      "markdown",
      "message-list",
      "plan",
      "reasoning",
      "run-notice",
      "sources",
      "tool-call"
    ],
    code: `import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Run } from "effect-ui-components"
import { AgentStatus } from "#ui/agent-status"
import { ApprovalRequest } from "#ui/approval-request"
import { ChatAnnouncer } from "#ui/chat-announcer"
import { ChatComposer } from "#ui/chat-composer"
import { ChatMessage } from "#ui/chat-message"
import { Markdown } from "#ui/markdown"
import { MessageList } from "#ui/message-list"
import { Plan } from "#ui/plan"
import { ToolCall } from "#ui/tool-call"

const Msg = UiSchema.TaggedEnum({
  Typed: { value: Schema.String },
  Sent: {},
  Stopped: {},
  Approved: { id: Schema.String },
  Denied: { id: Schema.String }
})

export const AgentWorkspace = Html.component({
  name: "AgentWorkspace",
  model: Schema.Struct({ run: Run.Run, draft: Schema.String }),
  message: Msg
}).make({
  init: () => ({ run: Run.initial, draft: "" }),
  update: {
    Typed: ($, { value }) => $.set({ ...$.model, draft: value }),
    Sent: ($) => $.set({ ...$.model, draft: "" }),
    Stopped: ($) => $.set($.model),
    Approved: ($, { id }) => $.set({ ...$.model, run: Run.answer($.model.run, { id, approved: true }).run }),
    Denied: ($, { id }) => $.set({ ...$.model, run: Run.answer($.model.run, { id, approved: false }).run })
  },
  view: (h, model) =>
    h.div.class("grid gap-4 lg:grid-cols-[1fr_18rem]").children(
      h.div.class("grid gap-3 rounded-xl border bg-card p-4").children(
        AgentStatus(h, { state: model.run.status === "waiting" ? "waiting" : model.run.status === "running" ? "working" : "done", live: true }),
        MessageList(h, {
          key: "messages",
          items: model.run.messages,
          renderItem: (message) =>
            ChatMessage(h, {
              role: message.role,
              content: Markdown(h, { key: message.id, source: message.text })
            })
        }),
        ...model.run.toolCalls.map((call) => ToolCall(h, { key: call.id, call })),
        ...(model.run.interrupt === undefined
          ? []
          : [
              ApprovalRequest(h, {
                key: model.run.interrupt.id,
                interrupt: model.run.interrupt,
                onApprove: () => Msg.Approved({ id: model.run.interrupt!.id }),
                onDeny: () => Msg.Denied({ id: model.run.interrupt!.id })
              })
            ]),
        ChatComposer(h, {
          key: "composer",
          value: model.draft,
          busy: model.run.status === "running",
          onUpdate: (value) => Msg.Typed({ value }),
          onSend: () => Msg.Sent(),
          onStop: () => Msg.Stopped()
        }),
        ChatAnnouncer(h, { announcement: Run.announcement(model.run) })
      ),
      Plan(h, {
        title: "Run plan",
        tasks: [
          { id: "1", label: "Fetch recent metrics", state: "done" },
          { id: "2", label: "Draft release summary", state: "working" },
          { id: "3", label: "Await approval to publish", state: "pending" }
        ]
      })
    )
})`
  },
  {
    id: "settings",
    title: "Workspace Settings & Team",
    summary: "Sectioned settings forms, workspace name management, and a team roster with per-person accessible role pickers and removal actions.",
    fileName: "WorkspaceSettings.ts",
    components: ["page-header", "settings-section", "members-list", "input", "button", "badge"],
    code: `import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "#ui/button"
import { Input } from "#ui/input"
import { MembersList } from "#ui/members-list"
import { PageHeader } from "#ui/page-header"
import { SettingsSection } from "#ui/settings-section"

const Member = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
  role: Schema.String,
  invited: Schema.optionalKey(Schema.Boolean)
})

const Msg = UiSchema.TaggedEnum({
  Named: { value: Schema.String },
  ChangedRole: { id: Schema.String, role: Schema.String },
  Removed: { id: Schema.String }
})

export const WorkspaceSettings = Html.component({
  name: "WorkspaceSettings",
  model: Schema.Struct({ workspace: Schema.String, members: Schema.Array(Member) }),
  message: Msg
}).make({
  init: () => ({
    workspace: "Acme Studio",
    members: [
      { id: "1", name: "Ada Lee", email: "ada@acme.dev", role: "owner" },
      { id: "2", name: "Sam Patel", email: "sam@acme.dev", role: "editor" },
      { id: "3", name: "Joao Silva", email: "joao@acme.dev", role: "viewer", invited: true }
    ]
  }),
  update: {
    Named: ($, { value }) => $.set({ ...$.model, workspace: value }),
    ChangedRole: ($, { id, role }) =>
      $.set({ ...$.model, members: $.model.members.map((m) => (m.id === id ? { ...m, role } : m)) }),
    Removed: ($, { id }) =>
      $.set({ ...$.model, members: $.model.members.filter((m) => m.id !== id) })
  },
  view: (h, model) =>
    h.div.class("grid gap-6").children(
      PageHeader(h, { title: "Workspace settings", description: "Manage identity and team access." }),
      SettingsSection(h, {
        id: "general",
        title: "General",
        description: "Shown across dashboards, invites and billing receipts.",
        children: h.label.class("grid gap-1.5 text-xs font-medium").children(
          "Workspace name",
          Input(h, { props: { value: model.workspace }, onUpdate: ({ value }) => Msg.Named({ value }) })
        ),
        footer: Button(h, { variant: "brand", size: "sm" }).children("Save changes")
      }),
      SettingsSection(h, {
        id: "team",
        title: "Team members",
        description: "Each person's role picker and remove action carries their name for screen readers.",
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
          onRemove: (id) => Msg.Removed({ id })
        })
      })
    )
})`
  }
]
