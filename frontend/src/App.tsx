import { useCallback, useEffect, useRef, useState } from "react"
import { useData } from "./api/client"
import { Breakdowns } from "./Breakdowns"
import { Panel, Transactions } from "./Transactions"
import { getPanel, useNavigation, type OpenPanel } from "./navigation"
import { PeriodFilter } from "./PeriodFilter"
import { RecordDialog, type RecordKind } from "./RecordDialog"
import type { components } from "./api/schema"
import { DataState } from "./DataState"
import { formatDate, useLanguage } from "./i18n"
import { money, percent } from "./money"
import "./styles.css"

export default function App() {
  const { language, setLanguage, t } = useLanguage()
  const { period, transactions, params, open, close, setPeriod, setView } = useNavigation()
  const { state, retry, attempt: revision } = useData("report", period)
  const updates = useRef<BroadcastChannel>(null)
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return
    const channel = new BroadcastChannel("marketplace.records")
    updates.current = channel
    channel.onmessage = retry
    return () => {
      channel.close()
      updates.current = null
    }
  }, [retry])

  function refreshRecords() {
    retry()
    updates.current?.postMessage("refresh")
  }

  const [dialog, setDialog] = useState<RecordKind>()
  // NOTE: Keep the listener attached while the navigation hook handles the same popstate event.
  const closeRecord = useCallback(() => setDialog(undefined), [])
  const [saved, setSaved] = useState<{ kind: RecordKind; date: string }>()
  const outsidePeriod = saved && ((period.from && saved.date < period.from) || (period.to && saved.date > period.to))
  const asOf = state.data?.stock_as_of
  const panel = state.data && getPanel(params, state.data, language)
  const preset = params.get("period")
  return (
    <>
      <header className="topbar">
        <div className="container">
          <div className="brand">
            <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="9" fill="currentColor" />
              <path d="M7 25V16L11 14V25ZM14 25V12L18 10V25Z" fill="#fff" />
              <path d="M21 25V8L25 6V25Z" fill="#a5efb9" />
            </svg>
            {t.title}
          </div>
          <div className="record-actions">
            {(["receipts", "sales"] as const).map(kind => (
              <button key={kind} aria-haspopup="dialog" onClick={() => { setSaved(undefined); setDialog(kind) }}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 8H14M8 2V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {kind === "sales" ? t.addSale : t.addReceipt}
              </button>
            ))}
          </div>
          <div className="languages">
            <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>{t.en}</button>
            <input
              type="range" min={0} max={1} step={1}
              aria-label={t.language} aria-valuetext={t.languageName}
              value={language === "ru" ? 1 : 0}
              onChange={event => setLanguage(event.currentTarget.valueAsNumber === 1 ? "ru" : "en")}
            />
            <button type="button" aria-pressed={language === "ru"} onClick={() => setLanguage("ru")}>{t.ru}</button>
          </div>
        </div>
      </header>
      <main className="container">
        {saved && (
          <div className="record-notice" role="status">
            <span>{saved.kind === "sales" ? t.saleSaved : t.receiptSaved} {formatDate(saved.date, language)}. {outsidePeriod && t.outsidePeriod}</span>
            <button type="button" onClick={() => setSaved(undefined)}>{t.close}</button>
          </div>
        )}
        <header className="page-heading">
          <h1 className="views">
            <button aria-pressed={!transactions} onClick={() => setView(false)}>{t.overview}</button>
            <button aria-pressed={transactions} onClick={() => setView(true)}>{t.transactions}</button>
          </h1>
          <div className="period">
            <span>{t.stockAsOf} {asOf ? formatDate(asOf, language) : t.unavailable}</span>
          </div>
        </header>
        <PeriodFilter key={`${period.from}/${period.to}/${preset}`} period={period} preset={preset} setPeriod={setPeriod} />
        <DataState state={state} retry={retry} showWhenEmpty isEmpty={report => !transactions && !report.totals.sale_count}>
          {report => transactions ? <Transactions period={period} /> : (
            <>
              <Summary report={report} open={open} />
              <Waterfall totals={report.totals} open={open} />
              <Breakdowns report={report} open={open} />
              {panel && !dialog && <Panel period={period} panel={panel} close={close} retry={retry} />}
            </>
          )}
        </DataState>
      </main>
      {dialog && (
        <RecordDialog kind={dialog} revision={revision} close={closeRecord} refresh={refreshRecords} onSaved={date => {
          setSaved({ kind: dialog, date })
          closeRecord()
          refreshRecords()
        }} />
      )}
    </>
  )
}

function Summary({ report, open }: { report: components["schemas"]["Report"]; open: OpenPanel }) {
  const { t, language } = useLanguage()
  const { totals, stock_value_kop } = report
  const metrics = [
    [t.revenue, totals.revenue_kop, "revenue_kop"],
    [t.cogs, totals.cogs_kop, "cogs_kop"],
    [t.expenses, totals.expenses_kop, "expenses_kop"],
    [t.stock, stock_value_kop, "stock_value_kop"],
  ] as const
  return (
    <section className="summary">
      <dl className={totals.profit_kop < 0 ? "profit loss" : "profit"}>
        <div>
          <dt>{t.profit}</dt>
          <dd><button aria-label={`${t.profit} ${money(totals.profit_kop, language)}`} onClick={() => open("profit_kop")}>{money(totals.profit_kop, language)}</button></dd>
        </div>
        <div className="margin">
          <dt>{t.margin}</dt>
          <dd><button onClick={() => open("margin")}>{percent(totals.margin, language)}</button></dd>
        </div>
      </dl>
      <dl className="panel metrics">
        {metrics.map(([label, amount, metric]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><button aria-label={`${label} ${money(amount, language)}`} onClick={() => open(metric)}>{money(amount, language)}</button></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Waterfall({ totals, open }: { totals: components["schemas"]["Totals"]; open: OpenPanel }) {
  const { t, language } = useLanguage()
  const { revenue_kop: revenue, profit_kop: profit, sale_count: count } = totals
  const form = new Intl.PluralRules(language).select(count)
  const saleLabel = form === "one" ? t.saleOne : form === "few" ? t.saleFew : t.saleMany
  const low = Math.min(0, profit)
  const span = revenue - low || 1
  const position = (value: number) => `${100 * (value - low) / span}%`
  let cursor = revenue
  const deductions = [
    [t.cogs, totals.cogs_kop, "cogs_kop"],
    [t.commission, totals.commission_kop, "commission_kop"],
    [t.logistics, totals.logistics_kop, "logistics_kop"],
    [t.advertising, totals.advertising_kop, "advertising_kop"],
  ] as const
  const rows = [
    { label: t.revenue, amount: revenue, start: 0, tone: "income", metric: "revenue_kop" },
    ...deductions.map(([label, amount, metric]) => {
      cursor -= amount
      return { label, amount: -amount || 0, start: cursor, tone: "deduction", metric }
    }),
    { label: t.profit, amount: profit, start: low, tone: profit < 0 ? "negative" : "gain", metric: "profit_kop" },
  ] as const
  return (
    <section className="panel waterfall">
      <div className="section-heading">
        <h2>{t.breakdown}</h2>
        <button onClick={() => open("sale_count")}>{count.toLocaleString(language)} {saleLabel}</button>
      </div>
      {rows.map(({ label, amount, start, tone, metric }) => (
        <button key={label} className={`flow-row ${tone}`} onClick={() => open(metric, {}, tone === "deduction")}>
          <span>{label}</span>
          <div className="track" aria-hidden="true">
            <i style={{ left: position(0) }} />
            <div style={{ left: position(start), width: `${100 * Math.abs(amount) / span}%` }} />
          </div>
          <strong>{money(amount, language)}</strong>
        </button>
      ))}
    </section>
  )
}
