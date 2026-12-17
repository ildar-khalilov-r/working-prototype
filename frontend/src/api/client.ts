import { useCallback, useEffect, useMemo, useState } from "react";
import type { components, paths } from "./schema";

type Endpoint = "report" | "sales" | "receipts" | "catalog" | "expense-estimate";
type Get<K extends Endpoint> = paths[`/api/${K}/`]["get"];
type Query<K extends Endpoint> = K extends "catalog" ? Record<string, never> : NonNullable<Get<K>["parameters"]["query"]>;
export type Period = NonNullable<Get<"report">["parameters"]["query"]>;

export type RequestState<T> =
  | { status: "loading"; data?: never }
  | { status: "error"; data?: never; code?: string; fields?: components["schemas"]["EstimateQueryErrors"] }
  | { status: "ready"; data: T };

export function useData<K extends Endpoint>(endpoint: K, query: Query<K> | null, revision = 0) {
  type Data = Get<K>["responses"][200]["content"]["application/json"];
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const url = query === null ? null : `/api/${endpoint}/${params.size ? "?" + params : ""}`;
  const [attempt, setAttempt] = useState(0);
  // NOTE: Returning to an earlier URL or retrying it starts a distinct request.
  const request = useMemo(() => ({ url }), [url, attempt, revision]);
  const [result, setResult] = useState<{
    request: typeof request;
    state: RequestState<Data>;
    previousData?: Data;
  }>();

  useEffect(() => {
    if (request.url === null) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function load(address: string): Promise<RequestState<Data>> {
      try {
        const response = await fetch(address, { signal });
        if (response.status === 400) {
          if (endpoint === "expense-estimate") {
            const fields: components["schemas"]["EstimateQueryErrors"] = await response.json();
            return { status: "error", fields };
          }
          const errors: components["schemas"]["PeriodErrors"] = await response.json();
          const code = errors.from?.[0]?.code ?? errors.to?.[0]?.code;
          return { status: "error", code };
        }
        if (!response.ok) throw new Error(response.statusText);
        const data: Data = await response.json();
        return { status: "ready", data };
      } catch {
        return { status: "error" };
      }
    }

    void load(request.url).then(state => {
      if (signal.aborted) return;
      setResult(previous => ({
        request, state,
        // NOTE: Keep an open form mounted during catalog refreshes, never reuse estimates.
        previousData: endpoint === "catalog" ? state.data ?? previous?.previousData : undefined,
      }));
    });
    return () => controller.abort();
  }, [endpoint, request]);

  const retry = useCallback(() => {
    setAttempt((previous) => previous + 1);
  }, []);

  const state: RequestState<Data> = result?.request === request ? result.state : { status: "loading" };
  return { state, retry, attempt, previousData: result?.previousData };
}

export async function saveRecord(...[endpoint, payload]:
  | ["receipts", components["schemas"]["ReceiptCreate"]]
  | ["sales", components["schemas"]["SaleCreate"]]
) {
  const response = await fetch(`/api/${endpoint}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  // NOTE: A 201 confirms the write even if the unused response body is interrupted.
  if (response.status === 201) return { status: 201 } as const;
  if (response.status === 400) {
    const fields: components["schemas"]["ReceiptCreateErrors" | "SaleCreateErrors"] = await response.json();
    return { status: 400, fields } as const;
  }
  if (response.status === 409 && endpoint === "sales") {
    const conflict: components["schemas"]["StockConflict"] = await response.json();
    return { status: 409, conflict } as const;
  }
  throw new Error(response.statusText);
}
