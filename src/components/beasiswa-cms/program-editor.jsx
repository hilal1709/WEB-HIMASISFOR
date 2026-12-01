"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { newScholarship } from "@/lib/beasiswa-cms/schema";
import { ChoiceEditor } from "./page-editor";
import { editAt, Field, Move, moveAt, newId, optionPairs, Toggle } from "./fields";
import { FormEditor } from "./form-editor";
import styles from "./workspace.module.css";

const slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150);
const windowsOf = (item) => item.windows.map((window) => ({ ...window, repeat: window.repeat ?? /^\d\d-\d\d$/.test(window.open || window.close) }));
const label = (item) => item.name || "Program baru";

function PeriodEditor({ value, onChange }) {
  return <div className="space-y-3 border-t border-line pt-5">
    <h4 className="text-sm font-semibold">Periode pendaftaran</h4>
    <p className="text-xs text-navy/75">Waktu Indonesia Barat. Tanggal tutup berlaku sampai akhir hari.</p>
    {value.map((window, index) => <div key={index} className="grid items-end gap-3 border-b border-line pb-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Perulangan" value={window.repeat ? "annual" : "once"} options={[["once", "Sekali"], ["annual", "Tahunan"]]} onChange={(format) => {
        const repeat = format === "annual";
        onChange(editAt(value, index, { ...window, repeat, open: repeat ? window.open.slice(-5) : "", close: repeat ? window.close.slice(-5) : "" }));
      }} />
      {[["open", "Tanggal buka"], ["close", "Tanggal tutup"]].map(([key, title]) => <Field key={key} label={title} value={window[key]}
        type={window.repeat ? "text" : "date"} placeholder={window.repeat ? "MM-DD" : undefined} maxLength={window.repeat ? 5 : undefined}
        onChange={(text) => onChange(editAt(value, index, { ...window, [key]: text }))} />)}
      <Field label="Nama periode" value={window.label} onChange={(text) => onChange(editAt(value, index, { ...window, label: text }))} />
      <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
        <Move index={index} length={value.length} onMove={(offset) => onChange(moveAt(value, index, offset))} label={`periode ${index + 1}`} />
        <Button variant="ghost" type="button" size="sm" onClick={() => onChange(value.filter((_, i) => i !== index))}>Hapus periode</Button>
      </div>
    </div>)}
    <Button variant="outline-navy" size="sm" type="button" onClick={() => onChange([...value, { open: "", close: "", label: "", repeat: false }])}>Tambah periode</Button>
  </div>;
}

export function ProgramEditor({ value, onChange, publishedIds, initialPanel, initialProgram }) {
  const [selected, setSelected] = useState(() => value.items.find((item) => item.slug === initialProgram)?.id ?? "");
  const [panel, setPanel] = useState(initialPanel);
  const [remove, setRemove] = useState(false);
  const index = Math.max(0, value.items.findIndex((item) => item.id === selected));
  const item = value.items[index];
  const locked = item && publishedIds.includes(item.id);
  const setItems = (items) => onChange({ ...value, items });
  const setItem = (next) => setItems(editAt(value.items, index, next));
  const update = (key, next) => setItem({ ...item, [key]: next });
  const rule = (key, next) => update("rules", { ...item.rules, [key]: next });
  const add = () => {
    const next = newScholarship(newId());
    setItems([...value.items, next]);
    setSelected(next.id);
    setPanel("informasi");
  };

  return <div className="space-y-5">
    <section className={styles.editorSheet}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        {item && <Field label="Program yang disunting" className="min-w-48 flex-1 sm:max-w-xl" value={item.id} onChange={setSelected}
          options={value.items.map((entry) => [entry.id, `${label(entry)}${entry.hidden ? " · disembunyikan" : ""}`])} />}
        {!item && <p className="text-sm text-navy/75">Tambahkan program untuk mengisi daftar beasiswa.</p>}
        <Button type="button" variant="maroon" onClick={add} disabled={value.items.length >= 100}>Tambah beasiswa</Button>
      </div>
      {item && <>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <Toggle checked={!item.hidden} onChange={(visible) => update("hidden", !visible)}>Tampilkan program</Toggle>
          <div className="flex flex-wrap gap-2">
            <Move index={index} length={value.items.length} label="program" onMove={(offset) => setItems(moveAt(value.items, index, offset))} />
            <Button type="button" variant="ghost" size="sm" className="text-maroon" onClick={() => setRemove(true)}>Hapus program</Button>
          </div>
        </div>
        <Tabs value={panel} onValueChange={setPanel} className="min-w-0">
          <TabsList aria-label="Pengaturan program" className={styles.tabs}>
            <TabsTrigger className={styles.tab} value="informasi">Informasi</TabsTrigger>
            <TabsTrigger className={styles.tab} value="pendaftaran">Pendaftaran</TabsTrigger>
          </TabsList>
          <TabsContent value="informasi" className="space-y-5 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama beasiswa" value={item.name} onChange={(name) => setItem({ ...item, name, slug: !locked && (!item.slug || item.slug === slugify(item.name)) ? slugify(name) : item.slug })} />
              <Field label="Slug" value={item.slug} onChange={(slug) => update("slug", slug)} disabled={locked} hint={locked ? "Dipakai oleh tautan dan dompet beasiswa." : undefined} />
              <Field label="Penyelenggara" value={item.org} onChange={(org) => update("org", org)} />
              <Field label="Kategori" value={item.kind} options={[["", "Pilih kategori"], ...optionPairs(value.choices.kind)]} onChange={(kind) => update("kind", kind)} />
              <Field label="Monogram, maksimal 3 karakter" maxLength={3} value={item.mono} onChange={(mono) => update("mono", mono)} />
              <Field label="Cakupan UKT (%)" type="number" min={0} max={100} value={item.coverage} onChange={(coverage) => update("coverage", coverage)} />
              <Toggle checked={item.living} onChange={(living) => update("living", living)}>Termasuk biaya hidup</Toggle>
              <Toggle checked={item.sample} onChange={(sample) => update("sample", sample)}>Tandai sebagai contoh</Toggle>
              <Field label="Ringkasan program" className="sm:col-span-2" rows={3} value={item.lead} onChange={(lead) => update("lead", lead)} />
              <Field label="Manfaat, satu per baris" rows={4} value={item.covers.join("\n")} onChange={(text) => update("covers", text.split("\n"))} />
              <Field label="Dokumen, satu per baris" rows={4} value={item.docs.join("\n")} onChange={(text) => update("docs", text.split("\n"))} />
            </div>
            <div className="space-y-4 border-t border-line pt-5">
              <h3 className="text-sm font-semibold">Syarat kelayakan</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="IPK minimum" type="number" min={0} max={4} step="0.01" value={item.rules.ipk} onChange={(score) => rule("ipk", score)} />
                {["awal", "akhir"].map((title, i) => <Field key={title} label={`Semester ${title}`} type="number" min={1} max={8} value={item.rules.semester[i]} onChange={(number) => rule("semester", editAt(item.rules.semester, i, number))} />)}
                {[["income", "Batas penghasilan"], ["achievement", "Prestasi minimum"]].map(([key, title]) => <Field key={key} label={title} value={item.rules[key]}
                  options={[["", "Bebas"], ...optionPairs(value.choices[key])]} onChange={(choice) => rule(key, choice)} />)}
              </div>
              <fieldset className="flex flex-wrap gap-x-4"><legend className="text-sm font-semibold">Kelas yang diterima</legend>
                <p className="w-full text-xs leading-relaxed text-navy/75">Kosong berarti semua kelas.</p>
                {value.choices.kelas.map(({ key, label }) => <Toggle key={key} checked={item.rules.kelas.includes(key)} onChange={(checked) => rule("kelas", checked ? [...item.rules.kelas, key] : item.rules.kelas.filter((item) => item !== key))}>{label}</Toggle>)}
              </fieldset>
            </div>
            <div className="space-y-3 border-t border-line pt-5">
              <h3 className="text-sm font-semibold">Kewajiban penerima</h3>
              {item.keep.map((entry, i) => <div key={i} className="grid gap-3 border-b border-line pb-3 sm:grid-cols-2">
                <Field label={`Pasal ${i + 1}`} value={entry.clause} rows={3} onChange={(clause) => update("keep", editAt(item.keep, i, { ...entry, clause }))} />
                <Field label="Penjelasan singkat" value={entry.plain} rows={3} onChange={(plain) => update("keep", editAt(item.keep, i, { ...entry, plain }))} />
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <Move index={i} length={item.keep.length} label={`pasal ${i + 1}`} onMove={(offset) => update("keep", moveAt(item.keep, i, offset))} />
                  <Button variant="ghost" size="sm" type="button" onClick={() => update("keep", item.keep.filter((_, index) => index !== i))}>Hapus pasal</Button>
                </div>
              </div>)}
              <Button variant="outline-navy" size="sm" type="button" onClick={() => update("keep", [...item.keep, { clause: "", plain: "" }])}>Tambah pasal</Button>
            </div>
          </TabsContent>
          <TabsContent value="pendaftaran" className="space-y-5 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Kanal pendaftaran" value={item.registration.mode} options={[["link", "Tautan eksternal"], ["form", "Formulir internal"]]}
                onChange={(mode) => update("registration", { ...item.registration, mode })} />
              <Field label="Buka pendaftaran" value={item.registration.availability} options={[["closed", "Ditutup"], ["manual", "Buka manual"], ["scheduled", "Ikut jadwal"]]}
                onChange={(availability) => update("registration", { ...item.registration, availability })} />
            </div>
            {item.registration.mode === "link" && <Field label="Alamat pendaftaran" placeholder="https://" value={item.registration.href} onChange={(href) => update("registration", { ...item.registration, href })} />}
            <PeriodEditor value={windowsOf(item)} onChange={(windows) => update("windows", windows)} />
            {item.registration.mode === "form" && <FormEditor key={item.id} program={item} onChange={(registration) => update("registration", registration)} />}
          </TabsContent>
        </Tabs>
      </>}
    </section>
    <ChoiceEditor group="kind" choices={value.choices.kind} onChange={(kind) => onChange({ ...value, choices: { ...value.choices, kind } })} />
    <ConfirmModal open={remove} onOpenChange={setRemove} title={`Hapus ${item ? label(item) : "program"}?`} description="Program dihapus dari draf. Riwayat pendaftar tetap tersedia." destructive confirmLabel="Hapus program"
      onConfirm={() => { setItems(value.items.filter((entry) => entry.id !== item.id)); setSelected(""); setRemove(false); }} />
  </div>;
}
