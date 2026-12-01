import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./workspace.module.css";

export const fieldId = (path) => `faq-field-${path}`;
export const newKey = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 12)}`;

export function moveItem(items, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function Field({ path, label, value, onChange, multiline, options, errorPath, hint, type, maxLength }) {
  const id = fieldId(path);
  const invalid = errorPath === path;
  const control = {
    id, value, onChange: (event) => onChange(event.target.value),
    "aria-invalid": invalid || undefined, "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  return (
    <div className={styles.field}>
      <Label htmlFor={id}>{label}</Label>
      {options ? <select className={styles.select} {...control}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select> : multiline ? <Textarea {...control} rows={3} maxLength={maxLength} /> : <Input {...control} type={type} maxLength={maxLength} />}
      {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    </div>
  );
}

export function Toggle({ label, checked, onChange }) {
  return <label className={styles.toggle}>
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    {label}
  </label>;
}

export function OrderButtons({ label, up, down, onMove }) {
  return <span className={styles.order}>
    {[-1, 1].map((direction) => (
      <Button key={direction} type="button" variant="ghost" size="sm" className={styles.orderButton}
        aria-label={`Pindahkan ${label} ${direction === -1 ? "ke atas" : "ke bawah"}`}
        title={direction === -1 ? "Naik" : "Turun"} disabled={direction === -1 ? !up : !down} onClick={() => onMove(direction)}>
        <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className={cn(direction === 1 && "rotate-180")}>
          <path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Button>
    ))}
  </span>;
}
