"use client";

import { Children, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Search } from "lucide-react";
import { Icon } from "@/components/ui/Icon";
import type { FilterTab } from "@/components/ui/FilterTabs";

interface FilteredCollectionProps {
  tabs: FilterTab[];
  itemFilters: string[][];
  itemSearch?: string[];
  children: ReactNode;
  className: string;
  emptyText: string;
  searchPlaceholder?: string;
  defaultFilter?: string;
}

export function FilteredCollection({
  tabs,
  itemFilters,
  itemSearch = [],
  children,
  className,
  emptyText,
  searchPlaceholder,
  defaultFilter,
}: FilteredCollectionProps) {
  const [active, setActive] = useState(defaultFilter ?? tabs[0]?.value ?? "all");
  const [query, setQuery] = useState("");
  const childArray = Children.toArray(children);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visible = useMemo(
    () =>
      childArray.map((_, index) => {
        const matchesFilter = active === "all" || (itemFilters[index] ?? []).includes(active);
        const matchesSearch =
          !normalizedQuery ||
          (itemSearch[index] ?? "").toLocaleLowerCase().includes(normalizedQuery);
        return matchesFilter && matchesSearch;
      }),
    [active, childArray, itemFilters, itemSearch, normalizedQuery]
  );
  const visibleCount = visible.filter(Boolean).length;

  return (
    <>
      {searchPlaceholder && (
        <label className="feature-search mb-3 block">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search size={19} aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
          />
        </label>
      )}
      {tabs.length > 0 && (
        <div className="feature-filter mb-8" role="tablist" aria-label="Filter">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active === tab.value}
              className={active === tab.value ? "active" : ""}
              onClick={() => setActive(tab.value)}
            >
              {tab.icon && <Icon icon={tab.icon} className="text-base" />}
              <span>{tab.label}</span>
              {tab.count != null && <span className="feature-filter-count">{tab.count}</span>}
            </button>
          ))}
        </div>
      )}
      <div className={className}>
        {childArray.map((child, index) => (
          <div key={index} className={visible[index] ? "contents" : "hidden"}>
            {child}
          </div>
        ))}
      </div>
      {!visibleCount && (
        <div className="feature-empty" role="status">
          <Search size={50} aria-hidden="true" />
          <p>{emptyText}</p>
        </div>
      )}
    </>
  );
}

function useCopiedFlag() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  };
  return { copied, copy };
}

export function CopyLinkButton({
  url,
  label,
  successLabel,
}: {
  url: string;
  label: string;
  successLabel: string;
}) {
  const { copied, copy } = useCopiedFlag();
  return (
    <button
      type="button"
      className="btn-regular flex h-10 w-10 items-center justify-center rounded-lg"
      onClick={() => void copy(url)}
      title={copied ? successLabel : label}
      aria-label={copied ? successLabel : label}
    >
      {copied ? <Check size={17} /> : <Copy size={17} />}
    </button>
  );
}

export function CopyTextButton({
  url,
  label,
  successLabel,
}: {
  url: string;
  label: string;
  successLabel: string;
}) {
  const { copied, copy } = useCopiedFlag();
  return (
    <button
      type="button"
      className="shrink-0 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-opacity hover:opacity-85"
      onClick={() => void copy(url)}
    >
      {copied ? successLabel : label}
    </button>
  );
}
