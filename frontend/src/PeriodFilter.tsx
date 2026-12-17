import { useState } from "react"
import type { Period } from "./api/client"
import { formatDate, localDate, useLanguage } from "./i18n"

export function PeriodFilter({ period, preset, setPeriod }: {
  period: Period
  preset: string | null
  setPeriod: (period: Period, preset?: string) => void
}) {
  const { t, language } = useLanguage()
  const { from, to } = period
  const now = new Date()
  const today = localDate(now)
  const starts = {
    month: localDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    week: localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
  }
  const active = !(from || to) ? "allData"
    : (preset === "month" || preset === "week") && from === starts[preset] && to === today
    ? preset : "custom"
  const [custom, setCustom] = useState(active === "custom")

  function choose(key: "allData" | "month" | "week" | "custom") {
    setCustom(key === "custom")
    if (key === "custom") return
    if (key === "allData") return setPeriod({})
    setPeriod({ from: starts[key], to: today }, key)
  }

  const dates = [from, to].map(date => {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) return t.unavailable
    const parsed = new Date(date)
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return t.unavailable
    return formatDate(date, language)
  })
  return (
    <div className="period-filter">
      <div role="group" aria-label={t.period} className="period-buttons">
        {(["allData", "month", "week", "custom"] as const).map(key => (
          <button key={key} aria-pressed={key === active} onClick={() => choose(key)}>{t[key]}</button>
        ))}
      </div>
      {(from || to) && <span>{dates.join(" – ")}</span>}
      {custom && (
        <form onSubmit={event => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          setPeriod({ from: String(form.get("from")), to: String(form.get("to")) })
        }}>
          <label>{t.from} <input name="from" type="date" defaultValue={from} /></label>
          <label>{t.to} <input name="to" type="date" defaultValue={to} /></label>
          <button type="submit">{t.apply}</button>
        </form>
      )}
    </div>
  )
}
