"use client";

import { useState } from "react";
import { Icon } from "./Icon";

export interface FilterTab {
  value: string;
  label: string;
  count?: number;
  icon?: string;
}

export function FilterTabs({
  tabs,
  onChange,
}: {
  tabs: FilterTab[];
  onChange: (value: string) => void;
}) {
  const [active, setActive] = useState(tabs[0]?.value ?? "all");
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={active === tab.value}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${active === tab.value ? "bg-[var(--primary)] text-white" : "btn-regular"}`}
          onClick={() => {
            setActive(tab.value);
            onChange(tab.value);
          }}
        >
          {tab.icon && <Icon icon={tab.icon} className="text-base" />}
          <span>{tab.label}</span>
          {tab.count != null && <span className="opacity-65">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
