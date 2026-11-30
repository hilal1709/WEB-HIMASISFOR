"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BLOCKS, FIELD_TYPES } from "@/lib/layanan-cms/schema";
import { CopyEditor, EditorField, MascotPicker, Records, Toggle, newKey } from "./editor-fields";

const PANES = {
  pengaturan: [["teks", "Teks & SEO"]],
  hero: [["isi", "Pengantar & ilustrasi"], ["teks", "Teks pembuka"]],
  katalog: [["layanan", "Layanan"], ["kategori", "Kategori"], ["banner", "Banner"], ["teks", "Teks & modal"], ["formulir", "Formulir"], ["validasi", "Validasi"]],
  pelacak: [["teks", "Teks pelacak"], ["status", "Status tiket"]],
  lokasi: [["loket", "Kontak & jam"], ["ruang", "Ruang & denah"], ["teks", "Teks lokasi"]],
  bantuan: [["faq", "Pertanyaan"], ["links", "Tautan"], ["teks", "Teks & ilustrasi"]],
};

export const editorTitle = (block) => BLOCKS[block] ?? "Pengaturan halaman";
export const firstPane = (block) => PANES[block][0][0];

export function locateField(path = "") {
  if (path.startsWith("copy.")) {
    const group = path.split(".")[1];
    const block = { halaman: "pengaturan", detail: "katalog", formulir: "katalog", validasi: "katalog", kanal: "katalog", status: "pelacak" }[group] ?? group;
    const pane = ["formulir", "validasi", "status"].includes(group) ? group : "teks";
    if (PANES[block]) return [block, pane];
  }
  const area = path.split(".")[0];
  return {
    intro: ["hero", "isi"], notice: ["katalog", "banner"], services: ["katalog", "layanan"], categories: ["katalog", "kategori"],
    contact: ["lokasi", "loket"], hours: ["lokasi", "loket"], rooms: ["lokasi", "ruang"], links: ["bantuan", "links"], faq: ["bantuan", "faq"],
    media: {
      "media.mascot": ["hero", "isi"], "media.avatar": ["bantuan", "teks"], "media.floor": ["lokasi", "ruang"],
      "media.catalogEmpty": ["katalog", "teks"], "media.trackerEmpty": ["pelacak", "teks"], "media.success": ["katalog", "formulir"],
    }[path],
  }[area];
}

const modeChoices = [["optional", "Opsional"], ["required", "Wajib"], ["hidden", "Sembunyikan"]];
const fieldChoices = FIELD_TYPES.map((type, i) => [type, ["Teks singkat", "Paragraf", "Pilihan tunggal", "Tanggal"][i]]);
const listTitle = (value, index, fallback) => value?.trim() || `${fallback} ${index + 1}`;
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function DataFields({ fields, value, onChange, path, errorPath }) {
  return <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
    {fields.map(([name, label, { lines, ...options } = {}]) => (
      <div className={options.multiline ? "sm:col-span-2" : undefined} key={name}>
        <EditorField {...options} path={path + "." + name} errorPath={errorPath} label={label}
          value={lines ? (value[name] ?? []).join("\n") : value[name]}
          onChange={(next) => onChange({ ...value, [name]: lines ? next.split("\n") : next })} />
      </div>
    ))}
  </div>;
}

function ServiceFields({ service, setService, path, categories, channels, errorPath }) {
  return <div className="space-y-6">
    <DataFields value={service} onChange={setService} path={path} errorPath={errorPath} fields={[
      ["title", "Nama layanan"],
      ["category", "Kategori", { choices: [["", "Pilih kategori"], ...categories.map((item) => [item.key, item.label || item.key])] }],
      ["lead", "Ringkasan layanan", { multiline: true }],
      ["sla", "Estimasi hari kerja", { type: "number", min: 1, max: 365 }],
      ["channel", "Kanal", { choices: Object.entries(channels) }],
      ["output", "Hasil layanan", { multiline: true }],
      ["needs", "Syarat", { multiline: true, lines: true, hint: "Satu syarat per baris." }],
      ["steps", "Tahapan", { multiline: true, lines: true, hint: "Satu tahap per baris." }],
      ["phoneMode", "Kolom WhatsApp", { choices: modeChoices }],
      ["attachmentMode", "Kolom tautan lampiran", { choices: modeChoices }],
    ]} />
    <DataFields value={service.related ?? {}} onChange={(related) => setService({ ...service, related })}
      path={path + ".related"} errorPath={errorPath} fields={[["label", "Label tautan rujukan"], ["href", "Tujuan rujukan"]]} />
    <div className="flex flex-wrap gap-x-5">
      <Toggle label="Arsipkan layanan" checked={service.hidden === true} onChange={(hidden) => setService({ ...service, hidden })} />
      <Toggle label="Tandai sebagai contoh" checked={service.sample === true} onChange={(sample) => setService({ ...service, sample })} />
    </div>
    <Records label="Pertanyaan" items={service.fields} onChange={(fields) => setService({ ...service, fields })}
      create={() => ({ name: newKey("isian"), label: "", type: "text", placeholder: "", hint: "", options: [], required: false })}
      title={(item, index) => listTitle(item.label, index, "Pertanyaan")} path={path + ".fields"} errorPath={errorPath}>
      {(question, change, fieldPath) => <>
        <DataFields value={question} onChange={change} path={fieldPath} errorPath={errorPath} fields={[
          ["label", "Label pertanyaan"], ["type", "Jenis jawaban", { choices: fieldChoices }],
          ["placeholder", "Contoh isian"], ["hint", "Petunjuk"],
          ...(question.type === "select" ? [["options", "Pilihan jawaban", { multiline: true, lines: true, hint: "Satu pilihan per baris." }]] : []),
        ]} />
        <Toggle label="Wajib diisi" checked={question.required} onChange={(required) => change({ ...question, required })} />
      </>}
    </Records>
  </div>;
}

function HoursEditor({ slots, days, onChange, errorPath }) {
  const setSlot = (day, entry) => onChange([
    ...slots.filter((slot) => slot.day !== day),
    ...(entry ? [entry] : []),
  ].sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)));
  return <section className="space-y-3">
    <h3 className="font-serif text-xl text-navy">Jadwal loket</h3>
    <div className="divide-y divide-line border-y border-line">
      {DAY_ORDER.map((day) => {
        const slot = slots.find((item) => item.day === day);
        const path = "hours." + day;
        return <fieldset key={day} className="grid gap-2 py-3 lg:grid-cols-[9rem_1fr]" data-field={path}>
          <legend className="sr-only">{days[day]}</legend>
          <Toggle label={days[day]} checked={Boolean(slot)} onChange={(open) => setSlot(day, open ? { day, open: "08:00", close: "15:30", rest: null } : null)} />
          {slot ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Buka", slot.open, "open"],
              ["Tutup", slot.close, "close"],
              ["Mulai rehat", slot.rest?.[0] ?? "", "0"],
              ["Selesai rehat", slot.rest?.[1] ?? "", "1"],
            ].map(([label, value, key]) => (
              <EditorField key={key} type="time" label={label} aria-label={label + " " + days[day]} value={value} path={path} errorPath={errorPath}
                onChange={(next) => {
                  if (key === "open" || key === "close") setSlot(day, { ...slot, [key]: next });
                  else {
                    const rest = [...(slot.rest ?? ["", ""])];
                    rest[Number(key)] = next;
                    setSlot(day, { ...slot, rest: rest.some(Boolean) ? rest : null });
                  }
                }} />
            ))}
          </div> : <span className="self-center text-sm text-navy/60">Tutup</span>}
        </fieldset>;
      })}
    </div>
  </section>;
}

export function BlockEditor({ block, pane, onPane, value, update, publishedKeys, errorPath }) {
  const copy = (groups) => <CopyEditor groups={groups} value={value.copy} onChange={(next) => update("copy", next)} errorPath={errorPath} />;
  const media = (name, label, hint) => <EditorField label={label} value={value.media[name]} onChange={(next) => update("media", { ...value.media, [name]: next })}
    hint={hint} path={"media." + name} errorPath={errorPath} />;
  const serviceOptions = [["", "Pilih dari semua layanan"], ...value.services.map((service) => [service.key, service.title || service.key])];

  let body;
  if (block === "pengaturan") body = copy(["halaman"]);
  if (block === "hero") body = pane === "isi" ? <>
    <EditorField label="Pengantar halaman" value={value.intro.body} onChange={(body) => update("intro", { body })} multiline path="intro.body" errorPath={errorPath} />
    <MascotPicker value={value.media.mascot} onChange={(mascot) => update("media", { ...value.media, mascot })} />
  </> : copy(["hero"]);
  if (block === "katalog") {
    if (pane === "layanan") body = <Records label="Layanan" items={value.services} onChange={(next) => update("services", next)}
      create={() => ({
        key: newKey("layanan"), category: value.categories[0]?.key ?? "", title: "", lead: "", sla: 1, channel: "daring",
        output: "", needs: [], steps: [], fields: [], related: null, attachmentMode: "optional", phoneMode: "optional", hidden: false, sample: false,
      })}
      title={(service, i) => listTitle(service.title, i, "Layanan baru")} canRemove={(service) => !publishedKeys.includes(service.key)}
      search path="services" errorPath={errorPath}>
      {(service, setService, path) => <ServiceFields service={service} setService={setService} path={path} categories={value.categories} channels={value.copy.kanal} errorPath={errorPath} />}
    </Records>;
    if (pane === "kategori") body = <Records label="Kategori" items={value.categories} onChange={(next) => update("categories", next)}
      create={() => ({ key: newKey("kategori"), label: "", note: "", lottie: "", hidden: false })}
      title={(item, i) => listTitle(item.label, i, "Kategori baru")} canRemove={(item) => !value.services.some((service) => service.category === item.key)}
      path="categories" errorPath={errorPath}>
      {(item, change, path) => <>
        <DataFields value={item} onChange={change} path={path} errorPath={errorPath} fields={[
          ["label", "Nama kategori"], ["lottie", "Ilustrasi Lottie", { hint: "Contoh /lottie/calendar.json" }], ["note", "Keterangan kategori", { multiline: true }],
        ]} />
        <Toggle label="Sembunyikan kategori" checked={item.hidden === true} onChange={(hidden) => change({ ...item, hidden })} />
      </>}
    </Records>;
    if (pane === "banner") body = <>
      <Toggle label="Tampilkan banner di katalog" checked={value.notice.visible} onChange={(visible) => update("notice", { ...value.notice, visible })} />
      <DataFields value={value.notice} onChange={(next) => update("notice", next)} path="notice" errorPath={errorPath} fields={[
        ["title", "Judul banner"], ["body", "Isi banner", { multiline: true }],
        ["action", "Aksi", { choices: [["apply", "Buka pengajuan"], ["link", "Buka tautan"], ["none", "Tanpa tombol"]] }],
        ...(value.notice.action !== "none" ? [["label", "Label tombol"]] : []),
        ...(value.notice.action === "apply" ? [["service", "Layanan tujuan", { choices: serviceOptions }]] : []),
        ...(value.notice.action === "link" ? [["href", "Tautan tujuan"]] : []),
      ]} />
      <Toggle label="Tandai sebagai contoh" checked={value.notice.sample === true} onChange={(sample) => update("notice", { ...value.notice, sample })} />
    </>;
    if (pane === "teks") body = <>{media("catalogEmpty", "Ilustrasi hasil kosong", "Path aset lokal /lottie/… atau kosongkan.")}{copy(["katalog", "detail", "kanal"])}</>;
    if (pane === "formulir") body = <>{media("success", "Ilustrasi pengajuan berhasil", "Path aset lokal /lottie/… atau kosongkan.")}{copy(["formulir"])}</>;
    if (pane === "validasi") body = copy(["validasi"]);
  }
  if (block === "pelacak") body = pane === "status" ? copy(["status"]) : <>
    {media("trackerEmpty", "Ilustrasi tiket tidak ditemukan", "Path aset lokal /lottie/… atau kosongkan.")}
    {copy(["pelacak"])}
  </>;
  if (block === "lokasi") {
    if (pane === "loket") body = <>
      <DataFields value={value.contact} onChange={(next) => update("contact", next)} path="contact" errorPath={errorPath} fields={[
        ["room", "Nama ruang"], ["building", "Gedung dan lantai"], ["email", "Email sekretariat", { type: "email" }], ["whatsapp", "WhatsApp loket", { type: "tel" }], ["map", "Tautan peta"],
      ]} />
      <Toggle label="Tandai lokasi sebagai contoh" checked={value.contact.sample} onChange={(sample) => update("contact", { ...value.contact, sample })} />
      <HoursEditor slots={value.hours} days={value.copy.lokasi.hari} errorPath={errorPath} onChange={(next) => update("hours", next)} />
      <Toggle label="Tandai jadwal sebagai contoh" checked={value.hoursSample} onChange={(next) => update("hoursSample", next)} />
    </>;
    if (pane === "ruang") body = <>
      {media("floor", "Denah", "Gunakan “bawaan”, tautan gambar, atau kosongkan.")}
      <Records label="Ruang" items={value.rooms} onChange={(next) => update("rooms", next)}
        create={() => ({ key: newKey("ruang"), label: "", note: "", href: "", hidden: false })}
        title={(item, i) => listTitle(item.label, i, "Ruang baru")} path="rooms" errorPath={errorPath}>
        {(item, change, path) => <>
          <DataFields value={item} onChange={change} path={path} errorPath={errorPath} fields={[
            ["label", "Nama ruang"], ["href", "Tautan rujukan"], ["note", "Keterangan ruang", { multiline: true }],
          ]} />
          <Toggle label="Sembunyikan ruang" checked={item.hidden === true} onChange={(hidden) => change({ ...item, hidden })} />
        </>}
      </Records>
    </>;
    if (pane === "teks") body = copy(["lokasi"]);
  }
  if (block === "bantuan") {
    if (pane === "faq") body = <Records label="Pertanyaan" items={value.faq} onChange={(next) => update("faq", next)}
      create={() => ({ key: newKey("pertanyaan"), q: "", a: "", action: null, hidden: false })}
      title={(item, i) => listTitle(item.q, i, "Pertanyaan baru")} path="faq" errorPath={errorPath}>
      {(item, change, path) => <>
        <DataFields value={item} onChange={change} path={path} errorPath={errorPath} fields={[["q", "Pertanyaan"], ["a", "Jawaban", { multiline: true }]]} />
        <EditorField label="Aksi jawaban" value={item.action?.type ?? (item.action?.href ? "link" : "")}
          choices={[["", "Tanpa tombol"], ["apply", "Buka pengajuan"], ["track", "Buka pelacak"], ["link", "Buka tautan"]]}
          onChange={(type) => change({ ...item, action: type ? { ...item.action, type, label: item.action?.label ?? "" } : null })} />
        {item.action && <DataFields value={item.action} onChange={(action) => change({ ...item, action })} path={path + ".action"} errorPath={errorPath} fields={[
          ["label", "Label tombol"],
          ...(item.action.type === "apply" ? [["service", "Layanan tujuan", { choices: serviceOptions }]] : []),
          ...(item.action.type === "link" ? [["href", "Tautan tujuan"]] : []),
        ]} />}
        <Toggle label="Sembunyikan pertanyaan" checked={item.hidden === true} onChange={(hidden) => change({ ...item, hidden })} />
      </>}
    </Records>;
    if (pane === "links") body = <Records label="Tautan" items={value.links} onChange={(next) => update("links", next)}
      create={() => ({ title: "", href: "", kicker: "" })} title={(item, i) => listTitle(item.title, i, "Tautan baru")} path="links" errorPath={errorPath}>
      {(item, change, path) => <DataFields value={item} onChange={change} path={path} errorPath={errorPath} fields={[
        ["title", "Judul tautan"], ["href", "Tautan tujuan"], ["kicker", "Konteks"],
      ]} />}
    </Records>;
    if (pane === "teks") body = <>{media("avatar", "Avatar bantuan", "Tautan gambar atau path aset lokal.")}{copy(["bantuan"])}</>;
  }

  return <Tabs value={pane} onValueChange={onPane} className="gap-0">
    {PANES[block].length > 1 && <TabsList className="mb-6 flex h-auto w-full flex-wrap justify-start gap-1 rounded-none border-b border-line bg-transparent p-0">
      {PANES[block].map(([id, label]) => <TabsTrigger value={id} key={id}
        className="min-h-11 flex-none rounded-none border-x-0 border-t-0 border-b-2 border-transparent px-3 text-sm font-medium text-navy/75 data-[state=active]:border-maroon data-[state=active]:bg-transparent data-[state=active]:text-maroon data-[state=active]:shadow-none">
        {label}
      </TabsTrigger>)}
    </TabsList>}
    <TabsContent value={pane} className="space-y-5 outline-none">
      {body}
    </TabsContent>
  </Tabs>;
}
