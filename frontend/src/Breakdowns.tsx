import { useState } from "react"
import type { components } from "./api/schema"
import { formatDate, useLanguage } from "./i18n"
import { money, percent } from "./money"
import { metricLabels, type OpenPanel } from "./navigation"
import "./breakdowns.css"

type Props = { report: components["schemas"]["Report"]; open: OpenPanel }
type Bar = { label: string; value: number; select: () => void }

function Rankings({ groups, expense = false }: {
  groups: { title: string; bars: Bar[] }[]
  expense?: boolean
}) {
  const { language } = useLanguage()
  const values = groups.flatMap(group => group.bars.map(bar => bar.value))
  const low = Math.min(0, ...values)
  const span = Math.max(0, ...values) - low || 1
  const position = (n: number) => `${100 * (n - low) / span}%`
  return (
    <div className="rankings">
      {groups.map(({ title, bars }) => (
        <div key={title}>
          <h3>{title}</h3>
          {[...bars].sort((a, b) => b.value - a.value).map(({ label, value, select }) => (
            <button key={label} onClick={select}>
              {label}
              <strong className={value < 0 ? "negative" : ""}>{money(value, language)}</strong>
              <span className="rank-track" aria-hidden="true">
                <i style={{ left: position(0) }} />
                <span className={expense ? "expense-bar" : value < 0 ? "negative" : "gain"}
                  style={{ left: position(Math.min(0, value)), width: `${100 * Math.abs(value) / span}%` }} />
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function FinancialTable({ report, open }: Props) {
  const { t, language } = useLanguage()
  const groups = {
    byBoth: report.by_product_marketplace,
    byProduct: report.by_product,
    byMarketplace: report.by_marketplace,
  }
  const [group, setGroup] = useState<keyof typeof groups>("byBoth")
  const columns = ["revenue_kop", "cogs_kop", "expenses_kop", "profit_kop", "margin"] as const
  return (
    <>
      <div className="table-groups">
        {(["byBoth", "byProduct", "byMarketplace"] as const).map(key =>
          <button key={key} aria-pressed={key === group} onClick={() => setGroup(key)}>{t[key]}</button>
        )}
      </div>
      <table className="financial-table" aria-label={t[group]}>
        <thead>
          <tr>
            <th scope="col">{group === "byBoth" ? t.byBoth : group === "byProduct" ? t.product : t.marketplace}</th>
            {columns.map(metric => <th key={metric} scope="col">{t[metricLabels[metric]]}</th>)}
          </tr>
        </thead>
        <tbody>
          {groups[group].map(row => {
            const name = [
              "product_name" in row && row.product_name,
              "marketplace_name" in row && row.marketplace_name,
            ].filter(Boolean).join(" · ")
            return (
              <tr key={name}>
                <th scope="row">{name}</th>
                {columns.map(metric => {
                  const label = t[metricLabels[metric]]
                  const amount = metric === "margin" ? percent(row.margin, language) : money(row[metric], language)
                  return (
                    <td key={metric} data-label={label}>
                      <button aria-label={`${name} ${label} ${amount}`} onClick={() => open(metric, row)}>
                        {amount}
                      </button>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

function StockRow({ stock, open }: { stock: components["schemas"]["Stock"]; open: OpenPanel }) {
  const { t, language } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  function figures(row: typeof stock | components["schemas"]["Receipt"]) {
    const scope = { product_id: stock.product_id, receipt_id: "id" in row ? row.id : undefined }
    const name = "date" in row ? `${stock.product_name} ${formatDate(row.date, language)}` : stock.product_name
    const units = row.units_left.toLocaleString(language)
    const value = money(row.value_kop, language)
    return (
      <>
        <button aria-label={`${name} ${t.unitsLeft} ${units}`} onClick={() => open("units_left", scope)}>{units}</button>
        <button aria-label={`${name} ${t.stock} ${value}`} onClick={() => open("stock_value_kop", scope)}>{value}</button>
      </>
    )
  }
  return (
    <div className="stock-item">
      <div className="stock-grid">
        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{stock.product_name}</button>
        {figures(stock)}
      </div>
      {expanded && stock.layers.map(layer => (
        <div className="stock-grid stock-layer" key={layer.id}>
          <div>
            {t.receiptDate} {formatDate(layer.date, language)}
            <div>
              {t.unitCost}{" "}
              <button aria-label={`${stock.product_name} ${formatDate(layer.date, language)} ${t.unitCost} ${money(layer.unit_cost_kop, language)}`}
                onClick={() => open("unit_cost_kop", { product_id: stock.product_id, receipt_id: layer.id })}>
                {money(layer.unit_cost_kop, language)}
              </button>
            </div>
          </div>
          {figures(layer)}
        </div>
      ))}
    </div>
  )
}

export function Breakdowns({ report, open }: Props) {
  const { t, language } = useLanguage()
  const groups = (metric: "profit_kop" | "expenses_kop") => [
    {
      title: t.byProduct,
      bars: report.by_product.map(row => ({
        label: row.product_name, value: row[metric], select: () => open(metric, row),
      })),
    },
    {
      title: t.byMarketplace,
      bars: report.by_marketplace.map(row => ({
        label: row.marketplace_name, value: row[metric], select: () => open(metric, row),
      })),
    },
  ]
  const fees = ["commission_kop", "advertising_kop", "logistics_kop"] as const
  return (
    <>
      {report.totals.sale_count > 0 && (
        <>
          <section className="panel analytics-detail">
            <h2>{t.profitSources}</h2>
            <Rankings groups={groups("profit_kop")} />
            <FinancialTable report={report} open={open} />
          </section>
          <section className="panel analytics-detail">
            <h2>{t.expenseRanking}</h2>
            <Rankings expense groups={[
              {
                title: t.byType,
                bars: fees.map(metric => ({
                  label: t[metricLabels[metric]], value: report.totals[metric], select: () => open(metric),
                })),
              },
              ...groups("expenses_kop"),
            ]} />
          </section>
        </>
      )}
      <section className="panel analytics-detail">
        <div className="section-heading">
          <h2>{t.stockDetails}</h2>
          {report.stock_as_of && <span>{t.stockAsOf} {formatDate(report.stock_as_of, language)}</span>}
        </div>
        {report.stock.length ? (
          <div className="stock-grid stock-headers">
            <span>{t.product}</span><span>{t.unitsLeft}</span><span>{t.stock}</span>
          </div>
        ) : <p>{t.noStock}</p>}
        {report.stock.map(stock => <StockRow key={stock.product_id} stock={stock} open={open} />)}
      </section>
    </>
  )
}
