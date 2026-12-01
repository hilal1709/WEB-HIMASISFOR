"use client";
import { useId, useState } from "react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, FreeMode } from "swiper/modules";
import "swiper/css";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LAYANAN_COPY } from "@/lib/layanan-cms/copy";
import { MASCOTS } from "@/lib/layanan-cms/schema";
import { cn } from "@/lib/utils";

const control = "min-h-11 rounded-md border-navy/20 bg-white text-navy placeholder:text-navy/60 focus-visible:border-maroon focus-visible:ring-maroon/20";

export function EditorField({ label, value, onChange, hint, choices, multiline, type, path, errorPath, ...props }) {
  const id = useId();
  const error = Boolean(path && path === errorPath);
  const attrs = {
    id,
    value: value ?? "",
    onChange: (event) => onChange(event.target.value),
    "aria-invalid": error || undefined,
    "aria-describedby": hint ? id + "-hint" : undefined,
    className: cn(control, error && "border-maroon"),
    ...props,
  };
  return (
    <div className="min-w-0 space-y-1.5" data-field={path}>
      <Label htmlFor={id} className="text-sm font-semibold text-navy dark:text-navy">{label}</Label>
      {choices ? <select {...attrs} className={cn(attrs.className, "w-full border px-3 py-2 text-sm")}>
        {choices.map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select> : multiline ? <Textarea {...attrs} rows={3} /> : <Input {...attrs} type={type} />}
      {hint && <p id={id + "-hint"} className="text-xs leading-relaxed text-navy/70">{hint}</p>}
    </div>
  );
}

export function Toggle({ label, checked, onChange, disabled }) {
  return <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-navy">
    <input type="checkbox" className="size-4 accent-maroon" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    {label}
  </label>;
}

export function OrderButtons({ label, index, count, onMove }) {
  return <div className="flex gap-0.5">
    <Button size="sm" variant="ghost" type="button" aria-label={`Naikkan ${label}`} disabled={index === 0} onClick={() => onMove(-1)}>Naik</Button>
    <Button size="sm" variant="ghost" type="button" aria-label={`Turunkan ${label}`} disabled={index === count - 1} onClick={() => onMove(1)}>Turun</Button>
  </div>;
}

export function moved(items, from, to) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export const newKey = (prefix) => prefix + "-" + crypto.randomUUID().slice(0, 8);
const idOf = (item, index) => item.key ?? item.name ?? index;

export function Records({ label, items, onChange, create, title, children, search, canRemove = () => true, errorPath, path }) {
  const [opened, setOpened] = useState(null);
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("id");
  const visible = items.map((item, index) => {
    const id = idOf(item, index);
    const name = title(item, index);
    const itemPath = path + "." + id;
    const invalid = errorPath === itemPath || errorPath?.startsWith(itemPath + ".");
    return { item, index, id, name, itemPath, invalid };
  }).filter(({ name, id, invalid }) => name.toLocaleLowerCase("id").includes(q) || opened === id || invalid);
  return (
    <section className="space-y-3" data-field={path}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        {search ? <div className="w-full max-w-xs flex-1">
          <EditorField label={`Cari ${label.toLowerCase()}`} type="search" value={query} onChange={setQuery} />
        </div> : <h3 className="font-serif text-xl text-navy">{label}</h3>}
        <Button type="button" variant="outline-navy" size="sm" onClick={() => {
          const entry = create();
          setQuery("");
          setOpened(idOf(entry, items.length));
          onChange([...items, entry]);
        }}>Tambah {label.toLowerCase()}</Button>
      </div>
      {visible.length === 0 && <p className="border-y border-line py-5 text-sm text-navy/70">{items.length ? "Tidak ada hasil." : `Belum ada ${label.toLowerCase()}.`}</p>}
      {visible.length > 0 && <ul className="divide-y divide-line border-y border-line">
        {visible.map(({ item, index, id, name, itemPath, invalid }) => {
          const open = opened === id || invalid;
          return (
            <li key={id} data-field={itemPath}>
              <button type="button" aria-expanded={open} onClick={() => setOpened(open ? null : id)}
                className={cn("flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-sm font-semibold text-navy hover:text-maroon", open && "text-maroon")}>
                <span className="min-w-0 break-words">{name}</span>
                {item.hidden && <span className="shrink-0 text-xs font-normal text-navy/70">Tersembunyi</span>}
                <svg aria-hidden viewBox="0 0 16 16" className={cn("ml-auto size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}>
                  <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {open && <div className="space-y-4 border-t border-line bg-white/50 p-3 sm:p-5">
                {children(item, (next) => onChange(items.map((entry, i) => i === index ? next : entry)), itemPath, index)}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <OrderButtons label={name} index={index} count={items.length} onMove={(delta) => {
                    if (typeof id === "number") setOpened(index + delta);
                    onChange(moved(items, index, index + delta));
                  }} />
                  {canRemove(item) && <Button size="sm" variant="ghost" type="button" className="text-maroon" onClick={() => {
                    setOpened(null);
                    onChange(items.filter((_, i) => i !== index));
                  }}>Hapus</Button>}
                </div>
              </div>}
            </li>
          );
        })}
      </ul>}
    </section>
  );
}

const groupNames = {
  halaman: "Identitas halaman",
  hero: "Pembuka",
  katalog: "Katalog",
  detail: "Modal layanan",
  formulir: "Formulir",
  pelacak: "Pelacak",
  lokasi: "Lokasi & jam",
  bantuan: "Bantuan",
  validasi: "Validasi & galat",
  kanal: "Nama kanal",
  status: "Status tiket",
};
const friendly = (key) => {
  const label = key.replace(/-/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export function CopyEditor({ groups, value, onChange, errorPath }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("id");
  const sections = groups.map((group) => [
    group,
    Object.entries(LAYANAN_COPY[group]).filter(([key, example]) => {
      const match = [groupNames[group], friendly(key), example, value[group][key]].join(" ").toLocaleLowerCase("id");
      return match.includes(q) || errorPath === `copy.${group}.${key}`;
    }),
  ]).filter(([, fields]) => fields.length);
  return <div className="space-y-6">
    <div className="max-w-xs">
      <EditorField type="search" label="Cari teks" onChange={setQuery} value={query} />
    </div>
    {!sections.length && <p className="text-sm text-navy/70">Tidak ada teks yang cocok.</p>}
    {sections.map(([group, fields]) => (
      <section key={group} className="space-y-4 border-t border-line pt-5">
        <h3 className="font-serif text-xl text-navy">{groupNames[group]}</h3>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {fields.map(([key, example]) => {
            const path = `copy.${group}.${key}`;
            const label = friendly(key);
            const update = (next) => onChange({ ...value, [group]: { ...value[group], [key]: next } });
            const current = value[group][key];
            const vars = typeof example === "string" ? example.match(/\{[a-zA-Z]+\}/g) : null;
            if (Array.isArray(example) && key !== "contohPencarian") return (
              <fieldset key={key} className="space-y-2 sm:col-span-2" data-field={path}>
                <legend className="mb-1 text-sm font-semibold">{label}</legend>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  {example.map((_, index) => <EditorField key={index} label={`Bagian ${index + 1}`} value={current[index]}
                    onChange={(next) => update(current.map((part, i) => i === index ? next : part))} errorPath={errorPath} path={path} />)}
                </div>
              </fieldset>
            );
            const multiline = Array.isArray(example) || example.length > 85;
            return <div className={multiline ? "sm:col-span-2" : undefined} key={key}>
              <EditorField label={label} multiline={multiline} value={Array.isArray(current) ? current.join("\n") : current}
                onChange={(next) => update(Array.isArray(current) ? next.split("\n") : next)}
                hint={vars ? "Variabel " + [...new Set(vars)].join(", ") : Array.isArray(example) ? "Satu pilihan per baris." : undefined}
                errorPath={errorPath} path={path} />
            </div>;
          })}
        </div>
      </section>
    ))}
  </div>;
}

export function MascotPicker({ value, onChange }) {
  const reduced = useReducedMotion();
  const option = (pose) => (
    <button type="button" aria-pressed={value === pose} onClick={() => onChange(pose)}
      className={cn("flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-[12px] font-semibold hover:border-maroon", value === pose ? "border-maroon bg-cream text-maroon" : "border-line bg-white text-navy")}>
      {pose && <Image src={`/mascot/elvo-${pose}.webp`} alt="" width={64} height={64} className="size-12 object-contain" />}
      {pose ? { wave: "Menyapa", confident: "Percaya diri", think: "Berpikir", proud: "Bangga", laugh: "Tertawa", "thumbs-up": "Jempol", run: "Berlari" }[pose] : "Tanpa Elvo"}
    </button>
  );
  const poses = ["", ...MASCOTS];
  return <fieldset className="min-w-0 space-y-2">
    <legend className="text-sm font-semibold text-navy">Ilustrasi pembuka</legend>
    <div className="hidden grid-cols-4 gap-2 sm:grid">
      {poses.map((pose) => <div key={pose}>{option(pose)}</div>)}
    </div>
    <div className="min-w-0 sm:hidden">
      <Swiper modules={[FreeMode, A11y]} freeMode={{ enabled: true, momentum: !reduced }} spaceBetween={8} slidesPerView={2.4} a11y={{ enabled: true }} speed={reduced ? 0 : 180}>
        {poses.map((pose) => <SwiperSlide key={pose}>{option(pose)}</SwiperSlide>)}
      </Swiper>
    </div>
  </fieldset>;
}
