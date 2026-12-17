import { dictionaries, type Language } from "./i18n"

export function parseMoney(raw: string): number | undefined {
  const match = /^(\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(raw.trim())
  if (!match) return
  const whole = match[1].replace(/\s/g, "")
  const kop = Number(whole + (match[2] ?? "").padEnd(2, "0"))
  return Number.isSafeInteger(kop) ? kop : undefined
}

function formatAmount(kop: number, language: Language, useGrouping: boolean) {
  // NOTE: Dividing the full amount by 100 can round the last kopeck at large values.
  const fraction = Math.abs(kop % 100)
  const whole = (Math.abs(kop) - fraction) / 100
  const signed = kop < 0 ? -whole : whole
  const formatter = new Intl.NumberFormat(language, { useGrouping, minimumFractionDigits: fraction ? 2 : 0 })
  if (!fraction) return formatter.format(signed)
  return formatter.formatToParts(signed)
    .map(part => part.type === "fraction" ? String(fraction).padStart(2, "0") : part.value)
    .join("")
}

export function editMoney(kop: number, language: Language) {
  return formatAmount(kop, language, false)
}

export function money(kop: number, language: Language) {
  const { currency } = dictionaries[language]
  return `${formatAmount(kop, language, true)}\u00a0${currency}`
}

export function percent(ratio: number | null, language: Language) {
  if (ratio === null) return dictionaries[language].unavailable
  return new Intl.NumberFormat(language, {
    style: "percent", maximumFractionDigits: 1,
  }).format(ratio)
}
