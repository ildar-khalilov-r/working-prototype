import type { ReactNode } from "react";
import type { RequestState } from "./api/client";
import { useLanguage } from "./i18n";

type DataStateProps<T> = {
  state: RequestState<T>;
  previousData?: T;
  retry: () => void;
  isEmpty: (data: T) => boolean;
  emptyText?: string;
  showWhenEmpty?: boolean;
  children: (data: T) => ReactNode;
};

export function DataState<T>({ state, previousData, retry, isEmpty, children, emptyText, showWhenEmpty }: DataStateProps<T>) {
  const { t } = useLanguage();
  const data = state.status === "ready" ? state.data : previousData;
  const empty = data !== undefined && isEmpty(data);
  return (
    <>
      {state.status === "loading" && <p className="state" role="status">{t.loading}</p>}
      {state.status === "error" && (
        <div className="state state-error" role="alert">
          {state.code === "invalid_range" ? t.invalidRange : state.code === "invalid" ? t.invalidDate : t.error}
          <button type="button" onClick={retry}>{t.retry}</button>
        </div>
      )}
      {state.status === "ready" && empty && <p className="state" role="status">{emptyText ?? t.empty}</p>}
      {data !== undefined && (!empty || showWhenEmpty) && children(data)}
    </>
  );
}
