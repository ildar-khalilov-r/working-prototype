import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useData, type Period } from "./api/client"
import type { components } from "./api/schema"
import { DataState } from "./DataState"
import { formatDate, useLanguage } from "./i18n"
import { money, percent } from "./money"
import type { PanelData } from "./navigation"
import "./transactions.css"

type Sale = components["schemas"]["Sale"]

function Calculation({ sale }: { sale: Sale }) {
  const { t, language } = useLanguage()
  const amount = (kop: number) => money(kop, language)
  const costs = sale.layers.map(layer =>
    `${layer.quantity.toLocaleString(language)} × ${amount(layer.unit_cost_kop)} (${t.receipt} ${formatDate(layer.receipt_date, language)})`
  )
  const lines = [
    [t.revenue, `${sale.quantity.toLocaleString(language)} × ${amount(sale.unit_price_kop)} = ${amount(sale.revenue_kop)}`],
    [t.fifo, `${costs.join(" + ")} = ${amount(sale.cogs_kop)}`],
    [t.commission, amount(sale.commission_kop)],
    [t.logistics, amount(sale.logistics_kop)],
    [t.advertising, amount(sale.advertising_kop)],
    [t.expenses, amount(sale.expenses_kop)],
    [t.profit, `${amount(sale.revenue_kop)} − ${amount(sale.cogs_kop)} − ${amount(sale.expenses_kop)} = ${amount(sale.profit_kop)}`],
    [t.margin, sale.margin === null ? t.unavailable :
      `${amount(sale.profit_kop)} ÷ ${amount(sale.revenue_kop)} = ${percent(sale.margin, language)}`],
  ]
  return (
    <dl className="calculation">
      {lines.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}

function Ledger({ title, headings, children }: { title: string; headings: string[]; children: ReactNode }) {
  return (
    <table className="ledger" aria-label={title}>
      <thead><tr>{headings.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  )
}

function SaleRow({ sale }: { sale: Sale }) {
  const { t, language } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <tr>
        <td data-label={t.date}>{formatDate(sale.date, language)}</td>
        <td data-label={t.product}>{sale.product_name}</td>
        <td data-label={t.marketplace}>{sale.marketplace_name}</td>
        <td data-label={t.quantity}>{sale.quantity.toLocaleString(language)}</td>
        <td data-label={t.unitPrice}>{money(sale.unit_price_kop, language)}</td>
        <td data-label={t.revenue}>{money(sale.revenue_kop, language)}</td>
        <td data-label={t.profit}><strong>{money(sale.profit_kop, language)}</strong></td>
        <td>
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {t.calculation}
          </button>
        </td>
      </tr>
      {expanded && <tr><td colSpan={8}><Calculation sale={sale} /></td></tr>}
    </>
  )
}

export function Transactions({ period }: { period: Period }) {
  const { t, language } = useLanguage()
  const sales = useData("sales", period)
  const receipts = useData("receipts", period)
  return (
    <>
      <section className="panel">
        <h2>{t.sales}</h2>
        <DataState {...sales} isEmpty={rows => !rows.length}>
          {rows => (
            <Ledger title={t.sales} headings={[
              t.date, t.product, t.marketplace, t.quantity, t.unitPrice, t.revenue, t.profit, t.calculation,
            ]}>
              {rows.map(sale => <SaleRow key={sale.id} sale={sale} />)}
            </Ledger>
          )}
        </DataState>
      </section>
      <section className="panel">
        <h2>{t.receipts}</h2>
        <DataState {...receipts} isEmpty={rows => !rows.length} emptyText={t.noReceipts}>
          {rows => (
            <Ledger title={t.receipts} headings={[t.date, t.product, t.quantity, t.unitCost, t.unitsLeft, t.value]}>
              {rows.map(row => (
                <tr key={row.id}>
                  <td data-label={t.date}>{formatDate(row.date, language)}</td>
                  <td data-label={t.product}>{row.product_name}</td>
                  <td data-label={t.quantity}>{row.quantity.toLocaleString(language)}</td>
                  <td data-label={t.unitCost}>{money(row.unit_cost_kop, language)}</td>
                  <td data-label={t.unitsLeft}>{row.units_left.toLocaleString(language)}</td>
                  <td data-label={t.value}><strong>{money(row.value_kop, language)}</strong></td>
                </tr>
              ))}
            </Ledger>
          )}
        </DataState>
      </section>
    </>
  )
}

type Scope = { period: Period; panel: PanelData }

function SaleList({ panel, period }: Scope) {
  const { language } = useLanguage()
  const { product_id, marketplace_id, metric } = panel
  const sales = useData("sales", { ...period, product_id, marketplace_id })

  function contribution(sale: Sale) {
    if (metric === "margin") return percent(sale.margin, language)
    if (metric === "sale_count") return (1).toLocaleString(language)
    if (metric === "stock_value_kop" || metric === "units_left" || metric === "unit_cost_kop") return
    const value = sale[metric]
    return money(panel.deduction && value ? -value : value, language)
  }

  return (
    <DataState {...sales} isEmpty={rows => !rows.length}>
      {rows => rows.map(sale => (
        <details key={sale.id}>
          <summary>
            <span>{sale.product_name}<small>{formatDate(sale.date, language)} · {sale.marketplace_name}</small></span>
            <strong>{contribution(sale)}</strong>
          </summary>
          <Calculation sale={sale} />
        </details>
      ))}
    </DataState>
  )
}

export function Panel({ period, panel, close, retry }: Scope & { close: () => void; retry: () => void }) {
  const { t, language } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog ref={dialog} className="trace-panel" aria-labelledby="trace-title"
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div>
        <header className="section-heading">
          <h2 id="trace-title">{panel.title}</h2>
          <button type="button" onClick={close}>{t.close}</button>
        </header>
        <div className="trace-total"><span>{t.total}</span><strong>{panel.total}</strong></div>
        {panel.layers ? (
          <DataState state={{ status: "ready", data: panel.layers }} retry={retry}
            isEmpty={layers => !layers.length} emptyText={t.noStock}>
            {layers => layers.map(layer => (
              <div className="trace-layer" key={layer.id}>
                <strong>{layer.product_name}</strong>
                <small>{t.receipt} {formatDate(layer.date, language)}</small>
                {layer.units_left.toLocaleString(language)} × {money(layer.unit_cost_kop, language)} = {money(layer.value_kop, language)}
              </div>
            ))}
          </DataState>
        ) : <SaleList panel={panel} period={period} />}
      </div>
    </dialog>
  )
}
