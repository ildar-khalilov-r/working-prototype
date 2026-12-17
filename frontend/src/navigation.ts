import { useEffect, useState } from "react"
import type { components } from "./api/schema"
import type { Period } from "./api/client"
import { dictionaries, type Language } from "./i18n"
import { money, percent } from "./money"

type Metric = keyof components["schemas"]["Totals"] | "stock_value_kop" | "units_left" | "unit_cost_kop"
type Scope = { product_id?: number; marketplace_id?: number; receipt_id?: number }
export type OpenPanel = (metric: Metric, scope?: Scope, deduction?: boolean) => void
export type PanelData = Scope & {
  metric: Metric
  title: string
  total: string
  layers?: components["schemas"]["Receipt"][]
  deduction?: boolean
}

export const metricLabels = {
  revenue_kop: "revenue", expenses_kop: "expenses", profit_kop: "profit",
  cogs_kop: "cogs", commission_kop: "commission", advertising_kop: "advertising",
  logistics_kop: "logistics", margin: "margin", sale_count: "sales",
  stock_value_kop: "stock", units_left: "unitsLeft", unit_cost_kop: "unitCost",
} as const

export function getPanel(
  params: URLSearchParams, report: components["schemas"]["Report"], language: Language,
): PanelData | undefined {
  const metric = params.get("metric") as Metric | null
  if (!metric || !Object.hasOwn(metricLabels, metric)) return
  const label = dictionaries[language][metricLabels[metric]]
  for (const key of ["product", "marketplace", "receipt"]) {
    const id = params.get(key)
    if (id !== null && (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))) return
  }
  const product_id = Number(params.get("product")) || undefined
  const marketplace_id = Number(params.get("marketplace")) || undefined
  const receipt_id = Number(params.get("receipt")) || undefined
  if (metric === "stock_value_kop" || metric === "units_left" || metric === "unit_cost_kop") {
    if (marketplace_id) return
    const stock = report.stock.find(row => row.product_id === product_id)
    const layer = stock?.layers.find(row => row.id === receipt_id)
    if ((product_id && !stock) || (receipt_id && !layer)) return
    const row = layer ?? stock
    let total: string
    if (metric === "units_left") {
      if (!row) return
      total = row.units_left.toLocaleString(language)
    } else if (metric === "unit_cost_kop") {
      if (!layer) return
      total = money(layer.unit_cost_kop, language)
    } else {
      total = money(row?.value_kop ?? report.stock_value_kop, language)
    }
    const layers = layer ? [layer] : stock?.layers ?? report.stock.flatMap(row => row.layers)
    return { metric, title: [label, stock?.product_name].filter(Boolean).join(" · "), total, layers }
  }
  if (receipt_id) return
  const product = report.by_product.find(row => row.product_id === product_id)
  const market = report.by_marketplace.find(row => row.marketplace_id === marketplace_id)
  const totals = product_id && marketplace_id
    ? report.by_product_marketplace.find(row =>
      row.product_id === product_id && row.marketplace_id === marketplace_id)
    : product_id ? product : marketplace_id ? market : report.totals
  if (!totals) return
  const title = [label, product?.product_name, market?.marketplace_name].filter(Boolean).join(" · ")
  const deduction = params.has("deduct") &&
    ["cogs_kop", "commission_kop", "logistics_kop", "advertising_kop"].includes(metric)
  const total = metric === "margin" ? percent(totals.margin, language)
    : metric === "sale_count" ? totals.sale_count.toLocaleString(language)
    : money(deduction ? -totals[metric] || 0 : totals[metric], language)
  return { metric, title, total, product_id, marketplace_id, deduction }
}

export function useNavigation() {
  const [search, setSearch] = useState(location.search)
  useEffect(() => {
    const restore = () => setSearch(location.search)
    addEventListener("popstate", restore)
    return () => removeEventListener("popstate", restore)
  }, [])
  const params = new URLSearchParams(search)
  const transactions = params.get("view") === "transactions"
  const period: Period = {
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
  }

  function navigate(query: URLSearchParams, replace = false) {
    const url = location.pathname + (query.size ? "?" + query : "")
    if (url === location.pathname + location.search) return
    if (replace) history.replaceState(null, "", url)
    else history.pushState({ openedPanel: query.has("metric") }, "", url)
    setSearch(location.search)
  }

  function base() {
    const query = new URLSearchParams(params)
    for (const key of ["metric", "product", "marketplace", "receipt", "deduct"]) query.delete(key)
    return query
  }

  const open: OpenPanel = (metric, scope, deduction) => {
    const query = base()
    query.set("metric", metric)
    if (scope?.product_id) query.set("product", String(scope.product_id))
    if (scope?.marketplace_id) query.set("marketplace", String(scope.marketplace_id))
    if (scope?.receipt_id) query.set("receipt", String(scope.receipt_id))
    if (deduction) query.set("deduct", "1")
    navigate(query)
  }
  function close() {
    if (history.state?.openedPanel) history.back()
    else navigate(base(), true)
  }
  function setView(showTransactions: boolean) {
    const query = base()
    if (showTransactions) query.set("view", "transactions")
    else query.delete("view")
    navigate(query)
  }
  function setPeriod({ from, to }: Period, preset?: string) {
    const query = new URLSearchParams()
    if (transactions) query.set("view", "transactions")
    if (preset) query.set("period", preset)
    if (from) query.set("from", from)
    if (to) query.set("to", to)
    navigate(query)
  }
  return { transactions, period, params, open, close, setView, setPeriod }
}
