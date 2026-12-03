"use client";

import { IconChevronDown } from "./icons";
import { SOURCE_LABEL, type Source } from "@/lib/types";

export { SOURCE_LABEL };

export default function SourceSelect({ value, onChange }: { value: Source; onChange: (s: Source) => void }) {
  return (
    <label className="source-label relative inline-flex cursor-pointer items-center gap-1 text-sm text-muted transition-colors hover:text-fg">
      <span aria-hidden>{SOURCE_LABEL[value]}</span>
      <IconChevronDown width={14} height={14} aria-hidden />
      <select
        aria-label="Choose papers from"
        value={value}
        onChange={(e) => onChange(e.target.value as Source)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="chi">{SOURCE_LABEL.chi}</option>
        <option value="all">{SOURCE_LABEL.all}</option>
      </select>
    </label>
  );
}
