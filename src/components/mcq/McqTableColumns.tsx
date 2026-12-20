/*
|-----------------------------------------
| setting up column visibility and ordering for quiz tables
|-----------------------------------------
*/
"use client";

import { ArrowDown, ArrowUp, Columns3, RotateCcw, X } from "lucide-react";
import { useId, useRef, useState, useSyncExternalStore } from "react";

type Layout<Key extends string> = { order: Key[]; hidden: Key[] };

function readLayout<Key extends string>(keys: Key[], raw: string | null): Layout<Key> {
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved?.order) && Array.isArray(saved.hidden)) {
        const order = [...new Set<Key>(saved.order.filter((key: Key) => keys.includes(key)).concat(keys))];
        const hidden = keys.filter((key) => saved.hidden.includes(key));
        if (hidden.length < keys.length) return { order, hidden };
      }
    } catch {
      // Fall back to the default columns for invalid browser data.
    }
  }
  return { order: keys, hidden: [] };
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("mcq-columns-changed", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("mcq-columns-changed", onChange);
  };
}

export function useMcqTableColumns<Key extends string>(table: "results" | "students", labels: Record<Key, string>) {
  const storageKey = `mcq:${table}:columns:v1`;
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [local, setLocal] = useState<Layout<Key>>();
  const keys = Object.keys(labels) as Key[];
  const layout = local ?? readLayout(keys, saved);
  const visible = layout.order.filter((key) => !layout.hidden.includes(key));
  function change(next: Layout<Key>) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event("mcq-columns-changed"));
      setLocal(undefined);
    } catch {
      setLocal(next);
    }
  }

  return {
    visible,
    controls: <ColumnSettings labels={labels} layout={layout} onChange={change} />,
  };
}

function ColumnSettings<Key extends string>({
  labels,
  layout: { order, hidden },
  onChange,
}: {
  labels: Record<Key, string>;
  layout: Layout<Key>;
  onChange: (next: Layout<Key>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  function toggle(key: Key) {
    const next = hidden.includes(key) ? hidden.filter((id) => id !== key) : [...hidden, key];
    if (next.length < order.length) onChange({ order, hidden: next });
  }
  function move(index: number, offset: number) {
    const next = [...order];
    const [key] = next.splice(index, 1);
    next.splice(index + offset, 0, key);
    onChange({ order: next, hidden });
  }
  return (
    <>
      <button
        type="button"
        className="secondary-button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Columns3 className="size-4" /> Columns
        <span className="text-stone-500">
          {order.length - hidden.length}/{order.length}
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="m-auto max-h-[90dvh] w-[min(24rem,94vw)] rounded-xm border border-[#eadfca] bg-white text-stone-800 shadow-xl backdrop:bg-stone-950/30"
      >
        <div className="flex max-h-[89dvh] flex-col">
          <header className="border-b border-[#eadfca] bg-[#fffaf0] p-4">
            <div className="flex items-center justify-between">
              <h3 id={title} className="font-semibold">
                Table columns
              </h3>
              <button
                type="button"
                className="icon-button"
                aria-label="Close columns"
                onClick={() => dialog.current?.close()}
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-stone-600">
              Check columns to show them. Move them up or down to set their order from left to right.
            </p>
          </header>
          <ul className="divide-y divide-stone-100 overflow-y-auto px-4">
            {order.map((key, index) => (
              <li key={key} className="flex items-center gap-2 py-1.5">
                <label className="flex min-h-8 flex-1 cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!hidden.includes(key)}
                    onChange={() => toggle(key)}
                    disabled={!hidden.includes(key) && hidden.length === order.length - 1}
                  />
                  <span className={hidden.includes(key) ? "text-stone-500" : "font-medium"}>{labels[key]}</span>
                </label>
                <button
                  type="button"
                  className="icon-button"
                  disabled={!index}
                  aria-label={`Move ${labels[key]} left`}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  disabled={index === order.length - 1}
                  aria-label={`Move ${labels[key]} right`}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <footer className="flex items-center justify-between border-t border-[#eadfca] p-4">
            <button
              type="button"
              className="secondary-button"
              onClick={() => onChange({ order: Object.keys(labels) as Key[], hidden: [] })}
            >
              <RotateCcw className="size-4" /> Reset
            </button>
            <button type="button" className="primary-button" onClick={() => dialog.current?.close()}>
              Done
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
}
