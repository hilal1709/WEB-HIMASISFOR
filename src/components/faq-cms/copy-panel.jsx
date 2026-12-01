import { COPY_GROUPS } from "@/lib/faq-cms/copy";
import { FAQ_ILLUSTRATIONS, FAQ_POSES } from "@/lib/faq-cms/schema";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Field, OrderButtons, Toggle, moveItem, newKey } from "./fields";
import styles from "./workspace.module.css";

const poses = [["", "Sembunyikan Elvo"], ...FAQ_POSES.map((name) => [name, `Elvo · ${name}`])];
const illustrations = [
  ["", "Tanpa ilustrasi"], ["qa-student", "Mahasiswa"], ["qa-campus", "Kampus"],
  ["qa-industry", "Industri"], ["qa-alumni", "Alumni"], ["empty-news", "Arsip kosong"],
].filter(([key]) => !key || FAQ_ILLUSTRATIONS.includes(key));

const lists = {
  breadcrumbs: { label: "Breadcrumb", item: "breadcrumb", fields: [["label", "Nama"], ["href", "Tujuan (opsional)"]] },
  hints: { label: "Saran pencarian", item: "saran", fields: [["label", "Kata kunci"]] },
  references: { label: "Tautan rujukan", item: "rujukan", fields: [["kicker", "Label"], ["title", "Judul tautan"], ["href", "Tujuan"]] },
};

function PageList({ path, items, replace, errorPath }) {
  const { label, item, fields } = lists[path];
  const blank = () => ({ key: newKey(path), ...Object.fromEntries(fields.map(([key]) => [key, ""])) });
  return <fieldset className={styles.pageList}>
    <legend>{label}</legend>
    {items.map((entry, i) => <div className={styles.listItem} key={entry.key}>
      <div className={styles.listItemFields}>
        {fields.map(([key, label]) => <Field key={key} path={`${path}.${i}.${key}`} label={label} value={entry[key]} errorPath={errorPath}
          maxLength={key === "href" ? 2000 : 300}
          onChange={(value) => replace(items.map((current) => current.key === entry.key ? { ...current, [key]: value } : current))} />)}
      </div>
      <div className={styles.rowActions}>
        <OrderButtons label={`${item} ${i + 1}`} up={i > 0} down={i < items.length - 1} onMove={(direction) => replace(moveItem(items, i, direction))} />
        <Button type="button" variant="ghost" size="sm" onClick={() => replace(items.filter(({ key }) => key !== entry.key))}>Hapus</Button>
      </div>
    </div>)}
    <Button type="button" variant="outline-navy" size="sm" onClick={() => replace([...items, blank()])}>Tambah {item}</Button>
  </fieldset>;
}

export function FaqCopyPanel({ open, onClose, onRestoreFocus, value, change, active, onGroup, errorPath, desks, busy }) {
  const { settings, banner } = value;
  const setting = (key, label, options, hint) => <Field path={`settings.${key}`} label={label} options={options} value={settings[key]}
    errorPath={errorPath} hint={hint} onChange={(entry) => change(`settings.${key}`, entry)} />;
  const toggle = (key, label) => <Toggle label={label} checked={settings[key]} onChange={(entry) => change(`settings.${key}`, entry)} />;
  const list = (path) => <PageList path={path} items={value[path]} errorPath={errorPath} replace={(items) => change(path, items)} />;
  return <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
    <SheetContent closeLabel="Tutup teks halaman" className={styles.sheet} onCloseAutoFocus={onRestoreFocus}>
      <header className={styles.sheetHeader}>
        <SheetTitle className={styles.sheetTitle}>Teks halaman</SheetTitle>
        <SheetDescription>Konten yang tampil pada FAQ publik.</SheetDescription>
      </header>
      <fieldset className={styles.sheetBody} disabled={busy}>
        {Object.entries(COPY_GROUPS).map(([group, { label, fields }]) => <section key={group} className={styles.copyGroup}>
          <h3 className="m-0">
            <button type="button" aria-expanded={active === group} aria-controls={`faq-copy-${group}`}
              className={styles.copyGroupButton} onClick={() => onGroup(active === group ? null : group)}>
              {label}<span className={styles.toggleGlyph} aria-hidden />
            </button>
          </h3>
          {active === group && <div id={`faq-copy-${group}`} className={styles.copyGroupFields}>
            {group === "loading" && toggle("showCurtain", "Tampilkan tirai pembuka")}
            {group === "hero" && setting("heroPose", "Maskot percakapan", poses)}
            {group === "catalog" && setting("emptyIllustration", "Ilustrasi saat hasil kosong", illustrations)}
            {group === "banner" && <>
              <Field path="banner.mode" label="Tampilkan banner" value={banner.mode}
                options={[["sample", "Saat ada kartu contoh"], ["always", "Selalu"], ["off", "Sembunyikan"]]} onChange={(entry) => change("banner.mode", entry)} />
              <Toggle label="Pengunjung boleh menutup banner" checked={banner.dismissible} onChange={(entry) => change("banner.dismissible", entry)} />
              <div className={styles.pair}>
                <Field path="banner.action.label" label="Label tombol banner" value={banner.action.label} onChange={(entry) => change("banner.action.label", entry)} />
                <Field path="banner.action.href" label="Tujuan tombol banner" value={banner.action.href} errorPath={errorPath} onChange={(entry) => change("banner.action.href", entry)} />
              </div>
            </>}
            {group === "feedback" && toggle("showFeedback", "Tampilkan penilaian jawaban")}
            {group === "ask" && <>
              {toggle("showAsk", "Tampilkan ajakan menulis pertanyaan")}
              {setting("contactHref", "Tautan tujuan umum setelah menyalin")}
              {setting("defaultDesk", "Meja tujuan umum", [["", "Kontak umum"], ...desks.map(({ key, name }) => [key, name])])}
              {setting("contactName", "Nama tujuan umum (opsional)")}
              {setting("contactDescription", "Keterangan tujuan umum (opsional)")}
            </>}
            {group === "closing" && <>{toggle("showClosing", "Tampilkan bagian penutup")}{setting("closingPose", "Maskot penutup", poses)}</>}
            {fields.map(([key, label, initial, long]) => {
              const tokens = initial.match(/\{[a-z]+\}/g);
              const path = `copy.${group}.${key}`;
              return <Field key={key} path={path} label={label} value={value.copy[group][key]} multiline={long}
                errorPath={errorPath} maxLength={long ? 2000 : 300}
                hint={tokens && `Isian otomatis ${[...new Set(tokens)].join(", ")}`}
                onChange={(entry) => change(path, entry)} />;
            })}
            {group === "hero" && <>{list("breadcrumbs")}{list("hints")}</>}
            {group === "closing" && list("references")}
          </div>}
        </section>)}
      </fieldset>
    </SheetContent>
  </Sheet>;
}

export function FaqAudiencesPanel({ open, onClose, onRestoreFocus, items, replace, onRemove, errorPath, busy }) {
  return <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
    <SheetContent closeLabel="Tutup kelompok pembaca" className={styles.sheet} onCloseAutoFocus={onRestoreFocus}>
      <header className={styles.sheetHeader}>
        <SheetTitle className={styles.sheetTitle}>Kelompok pembaca</SheetTitle>
        <SheetDescription>Kelompok ini tampil di pilihan pembaca pada FAQ publik.</SheetDescription>
      </header>
      <fieldset className={styles.sheetBody} disabled={busy}>
        {items.map((item, i) => <div className={styles.listItem} key={item.key}>
          <div className={styles.listItemFields}>
            <Field path={`personas.${i}.label`} label="Nama kelompok" value={item.label} errorPath={errorPath}
              onChange={(label) => replace(items.map((entry) => entry.key === item.key ? { ...entry, label } : entry))} />
            <Toggle label="Tampilkan di FAQ" checked={!item.hidden}
              onChange={(visible) => replace(items.map((entry) => entry.key === item.key ? { ...entry, hidden: !visible } : entry))} />
          </div>
          <div className={styles.rowActions}>
            <OrderButtons label={item.label || `kelompok ${i + 1}`} up={i > 0} down={i < items.length - 1}
              onMove={(direction) => replace(moveItem(items, i, direction))} />
            <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(item)}>Hapus</Button>
          </div>
        </div>)}
        <Button id="faq-add-audience" type="button" variant="outline-navy"
          onClick={() => replace([...items, { key: newKey("pembaca"), label: "", hidden: false }])}>Tambah kelompok</Button>
      </fieldset>
    </SheetContent>
  </Sheet>;
}
