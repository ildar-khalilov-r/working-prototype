import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react"
import { saveRecord, useData } from "./api/client"
import type { components } from "./api/schema"
import { DataState } from "./DataState"
import { formatDate, localDate, useLanguage } from "./i18n"
import { editMoney, parseMoney } from "./money"
import { metricLabels } from "./navigation"
import "./records.css"

export type RecordKind = "receipts" | "sales"
type Schemas = components["schemas"]
type Field = keyof (Schemas["ReceiptCreate"] & Schemas["SaleCreate"])
type FieldErrors = Schemas["ReceiptCreateErrors"] & Schemas["SaleCreateErrors"]
type FormErrors = Partial<Record<Field, string>> & { missingEstimate?: boolean }
type RecordProps = { onSaved: (date: string) => void; refresh: () => void; revision: number }
type DialogProps = RecordProps & { kind: RecordKind; close: () => void }

const expenses = ["commission_kop", "logistics_kop", "advertising_kop"] as const

function catalogOption(item: Schemas["CatalogItem"]) {
  return <option key={item.id} value={item.id}>{item.name}</option>
}

export function RecordDialog({ kind, close, onSaved, refresh, revision }: DialogProps) {
  const { t } = useLanguage()
  const catalog = useData("catalog", {}, revision)
  const dialog = useRef<HTMLDialogElement>(null)
  const [saving, setSaving] = useState(false)
  const sale = kind === "sales"

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  useLayoutEffect(() => {
    if (saving) return
    addEventListener("popstate", close)
    return () => removeEventListener("popstate", close)
  }, [saving, close])

  return (
    <dialog ref={dialog} className="record-dialog" aria-labelledby="record-title"
      onCancel={event => { event.preventDefault(); if (!saving) close() }}>
      <header className="section-heading">
        <h2 id="record-title">{sale ? t.addSale : t.addReceipt}</h2>
        <button type="button" disabled={saving} onClick={close}>{t.close}</button>
      </header>
      <DataState {...catalog} isEmpty={data => sale && (!data.products.length || !data.marketplaces.length)}
        emptyText={catalog.state.data?.products.length ? t.noMarkets : t.noProducts}>
        {data => <RecordForm sale={sale} catalog={data} saving={saving} setSaving={setSaving}
          revision={revision} catalogReady={catalog.state.status === "ready"} onSaved={onSaved} refresh={refresh} />}
      </DataState>
    </dialog>
  )
}

function RecordForm({ sale, catalog, catalogReady, saving, setSaving, onSaved, refresh, revision }: RecordProps & {
  sale: boolean
  catalog: Schemas["Catalog"]
  catalogReady: boolean
  saving: boolean
  setSaving: (value: boolean) => void
}) {
  const { t, language } = useLanguage()
  const [draft, setDraft] = useState<Partial<Record<Field, string>>>(() => ({
    date: localDate(new Date()),
    quantity: "1",
    product_id: String(catalog.products[0]?.id ?? ""),
    marketplace_id: String(catalog.marketplaces[0]?.id ?? ""),
  }))
  const [errors, setErrors] = useState<FormErrors>({})
  const [message, setMessage] = useState("")
  const form = useRef<HTMLFormElement>(null)
  const submitting = useRef(false)
  const quantity = Number(draft.quantity)
  const validQuantity = /^\d+$/.test(draft.quantity ?? "") && Number.isSafeInteger(quantity) && quantity > 0
  const priceField = sale ? "unit_price_kop" : "unit_cost_kop"
  const price = parseMoney(draft[priceField] ?? "")
  const query = sale && validQuantity && price !== undefined ? {
    product_id: Number(draft.product_id), marketplace_id: Number(draft.marketplace_id),
    quantity, unit_price_kop: price,
  } : null
  const estimate = useData("expense-estimate", query, revision)
  const estimateErrors = estimate.state.status === "error" ? estimate.state.fields : undefined
  const suggested = estimate.state.data
  const waiting = !catalogReady ||
    (!!query && estimate.state.status === "loading" && expenses.some(name => draft[name] === undefined))
  const values = { ...draft }
  // NOTE: Even an empty manual edit takes precedence over a later suggestion.
  if (suggested) {
    for (const field of expenses) values[field] ??= editMoney(suggested[field], language)
  }

  useLayoutEffect(() => {
    if (Object.keys(errors).length) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [errors])

  function fieldMessage(name: Field, fields?: FieldErrors) {
    const code = fields?.[name]?.[0]?.code
    if (!code) return
    if (code === "required" || code === "blank") return t.required
    if (code === "does_not_exist") return t.unknownItem
    if (code === "max_length") return t.tooLong
    if (code === "max_value") return t.tooLarge
    if (name === "date" && code === "invalid") return t.invalidDate
    if (name === "quantity" && (code === "invalid" || code === "min_value")) return t.invalidQuantity
    if (name.endsWith("_kop") && code === "min_value") return t.invalidAmount
    return t.invalidField
  }

  function field(name: Field, label: string, options?: ReactNode) {
    const missing = errors.missingEstimate && estimate.state.status === "error" && values[name] === undefined
    const error = errors[name] ?? fieldMessage(name, estimateErrors) ?? (missing ? t.invalidAmount : undefined)
    const props = {
      name, value: values[name] ?? "",
      "aria-invalid": !!error, "aria-describedby": error ? `error-${name}` : undefined,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setDraft({ ...draft, [name]: event.target.value })
        setErrors({})
        setMessage("")
      },
    }
    const amount = name.endsWith("_kop")
    return (
      <label key={name}>
        <span>{label}{amount && `, ${t.currency}`}</span>
        {options ? <select {...props}>{options}</select> : (
          <input {...props} type={name === "date" ? "date" : "text"}
            inputMode={amount ? "decimal" : name === "quantity" ? "numeric" : undefined} />
        )}
        {error && <small id={`error-${name}`}>{error}</small>}
      </label>
    )
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || waiting) return
    const invalid: FormErrors = {}
    const date = draft.date ?? ""
    const productName = draft.product_name?.trim() ?? ""
    if (!date) invalid.date = t.invalidDate
    if (!draft.product_id && !productName) invalid.product_name = t.required
    if (!validQuantity) invalid.quantity = t.invalidQuantity
    if (price === undefined) invalid[priceField] = t.invalidAmount
    let request: Parameters<typeof saveRecord> | undefined
    if (query) {
      const read = (field: (typeof expenses)[number]) => {
        const amount = parseMoney(values[field] ?? "")
        if (values[field] === undefined) invalid.missingEstimate = true
        else if (amount === undefined) invalid[field] = t.invalidAmount
        return amount
      }
      const commission_kop = read("commission_kop")
      const logistics_kop = read("logistics_kop")
      const advertising_kop = read("advertising_kop")
      if (commission_kop !== undefined && logistics_kop !== undefined && advertising_kop !== undefined) {
        request = ["sales", { ...query, date, commission_kop, logistics_kop, advertising_kop }]
      }
    } else if (!sale && price !== undefined) {
      const product = draft.product_id ? { product_id: Number(draft.product_id) } : { product_name: productName }
      request = ["receipts", { date, quantity, unit_cost_kop: price, ...product }]
    }
    if (!request || Object.keys(invalid).length) {
      setErrors(invalid)
      return
    }
    submitting.current = true
    setSaving(true)
    setMessage("")
    try {
      const result = await saveRecord(...request)
      if (result.status === 201) {
        onSaved(date)
        return
      }
      if (result.status === 409) {
        if (result.conflict.code !== "insufficient_stock") {
          setMessage(t.invalidField)
          return
        }
        const { is_new_sale, date, available, marketplace_name } = result.conflict
        const explain = is_new_sale ? t.shortage : t.laterShortage
        setMessage(explain(marketplace_name, formatDate(date, language), available.toLocaleString(language)))
      } else {
        const fields: FormErrors = {}
        for (const name of Object.keys(values) as Field[]) {
          const error = fieldMessage(name, result.fields)
          if (error) fields[name] = error
        }
        setErrors(fields)
        if (!Object.keys(fields).length || result.fields.non_field_errors) setMessage(t.invalidField)
      }
    } catch {
      setMessage(t.saveError)
      refresh()
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <fieldset disabled={saving}>
        <div className="record-grid">
          {field("date", t.date)}
          {field("product_id", t.product, <>
            {catalog.products.map(catalogOption)}
            {!sale && <option value="">{t.newProduct}</option>}
          </>)}
          {!sale && !draft.product_id && field("product_name", t.productName)}
          {sale && field("marketplace_id", t.marketplace, catalog.marketplaces.map(catalogOption))}
          {field("quantity", t.quantity)}
          {field(priceField, sale ? t.unitPrice : t.unitCost)}
        </div>
        {sale && (
          <section className="record-expenses">
            <h3>{t.expenses}</h3>
            <div className="record-hint" aria-live="polite">
              {query ? (
                <DataState {...estimate}
                  isEmpty={data => data.basis === "none"} emptyText={t.estimateBasis.none}>
                  {data => t.estimateBasis[data.basis]}
                </DataState>
              ) : t.estimateHint}
              {" "}{estimate.state.status === "error" ? t.enterExpenses : t.expenseHint}
            </div>
            <div className="record-grid">{expenses.map(name => field(name, t[metricLabels[name]]))}</div>
          </section>
        )}
        {message && <p role="alert">{message}</p>}
        <button className="record-save" type="submit" disabled={waiting}>
          {saving ? t.saving : t.save}
        </button>
      </fieldset>
    </form>
  )
}
