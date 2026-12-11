import { cn } from "@/lib/utils";

/** Label + native select. Native controls are the most reliable on low-end phones. */
export function SelectField({ id, label, value, onChange, options, className }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-base font-medium text-ink">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full min-w-0 rounded-2xl border border-line bg-background px-4 text-base text-ink hover:border-outline"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

/** Label wrapper for inputs and textareas. */
export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base font-medium text-ink">{label}</label>
      {children}
      {hint && <p className="text-base text-ink-muted">{hint}</p>}
    </div>
  );
}

/** A 48px-tall checkbox row: the whole row is the touch target. */
export function CheckRow({ id, label, checked, onChange, hint }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void; hint?: string }) {
  return (
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3 hover:bg-state-hover">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-brand" />
      <span className="flex min-w-0 flex-col">
        <span className="text-base text-ink">{label}</span>
        {hint && <span className="text-base text-ink-muted">{hint}</span>}
      </span>
    </label>
  );
}
