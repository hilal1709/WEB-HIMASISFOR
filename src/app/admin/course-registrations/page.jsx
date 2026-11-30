"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/loader";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { answerText, legacyDocumentsFor, REGISTRATION_STATUSES, responsesFor } from "@/lib/bootcamp-cms/registrations";
import { selectClass } from "@/components/bootcamp-cms/fields";

const statusLabel = { baru: "Baru", dihubungi: "Dihubungi", selesai: "Selesai", dibatalkan: "Dibatalkan" };
const typeLabel = { bootcamp: "Bootcamp", course: "Course", legacy: "Data lama" };
const stamp = (value) => new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

export default function CourseRegistrationsPage() {
  const [entries, setEntries] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [counts, setCounts] = useState({});
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [program, setProgram] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const toast = useToast();
  const filters = new URLSearchParams(Object.entries({ status, kind, program, q: search }).filter(([, value]) => value)).toString();

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(q.trim()); setPage(0); }, 240);
    return () => clearTimeout(timer);
  }, [q]);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/course-registrations?${filters}&cursor=${page}`, { signal: controller.signal, cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || "Gagal memuat pendaftar.");
        setEntries((current) => page ? [...current.filter((row) => row.id > page), ...result.data] : result.data);
        setPrograms(result.programs);
        setCounts(result.counts);
        setCursor(result.nextCursor);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [filters, page, refresh]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setDetailError("");
    try {
      const response = await fetch(`/api/course-registrations/${selected.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Gagal menyimpan perubahan.");
      setSelected({ ...selected, ...result.data });
      setPage(0);
      setRefresh((value) => value + 1);
      toast.success("Pendaftar diperbarui");
    } catch (error) { setDetailError(error.message); }
    finally { setSaving(false); }
  }

  const open = (row) => {
    setSelected(row);
    setDraft({ status: row.status, note: row.staffNote || "" });
    setDetailError("");
  };
  const answers = selected ? responsesFor(selected).filter(({ value }) => answerText(value)) : [];
  const legacyFiles = selected ? legacyDocumentsFor(selected) : [];
  return <div className="space-y-6 text-navy">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-gold pb-5">
      <h1 className="font-serif text-[clamp(1.9rem,3.6vw,3.1rem)] leading-tight">Pendaftar Bootcamp &amp; Course</h1>
      <Button asChild variant="outline-navy"><Link href="/admin/bootcamp">Katalog CMS</Link></Button>
    </header>
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-56 flex-1 space-y-1.5 text-sm font-semibold">Cari pendaftar<Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Nama, email, atau program" /></label>
      <label className="min-w-36 flex-1 space-y-1.5 text-sm font-semibold sm:max-w-44">Jenis<select className={selectClass} value={kind} onChange={(event) => { setKind(event.target.value); setProgram(""); setPage(0); }}>
        <option value="">Semua jenis</option>{Object.entries(typeLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label className="min-w-48 flex-1 space-y-1.5 text-sm font-semibold sm:max-w-64">Program<select className={selectClass} value={program} onChange={(event) => { setProgram(event.target.value); setPage(0); }}>
        <option value="">Semua program</option>{[...new Map(programs.filter((entry) => !kind || (entry.programType ?? "legacy") === kind).map((entry) => [entry.courseSlug, entry])).values()].map((entry) => <option key={entry.courseSlug} value={entry.courseSlug}>{entry.courseTitle}</option>)}
      </select></label>
      <Button asChild variant="maroon"><a href={`/api/course-registrations?format=csv&${filters}`}>Ekspor CSV</a></Button>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Filter status">
      {["", ...REGISTRATION_STATUSES].map((key) => <Button key={key} size="sm" variant={status === key ? "navy" : "outline-navy"} aria-pressed={status === key}
        onClick={() => { setStatus(key); setPage(0); }}>{statusLabel[key] ?? "Semua"} <span className="tabular-nums">{key ? counts[key] ?? 0 : Object.values(counts).reduce((sum, count) => sum + count, 0)}</span></Button>)}
    </div>
    {error && <Banner variant="danger" action={<Button size="sm" variant="outline-navy" onClick={() => setRefresh((value) => value + 1)}>Coba lagi</Button>}>{error}</Banner>}
    <section aria-label="Daftar pendaftar" aria-busy={loading} className="overflow-hidden rounded-lg border border-line bg-white">
      {loading && !page ? <div className="space-y-4 p-5">{[1, 2, 3].map((row) => <Skeleton key={row} className="h-12" />)}</div> : entries.length ? <ul className="divide-y divide-line">
        {entries.map((row) => <li key={row.id}>
          <button className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 text-left hover:bg-cream focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-maroon sm:px-6" onClick={() => open(row)}>
            <span className="min-w-0"><span className="block break-words font-serif text-lg leading-tight">{row.courseTitle}</span>
              <span className="mt-1 block break-words text-sm text-navy/75">{[row.name, row.email, typeLabel[row.programType ?? "legacy"]].filter(Boolean).join(" · ")}</span></span>
            <span className="text-right text-sm"><span className="font-semibold text-maroon">{statusLabel[row.status] ?? row.status}</span><span className="mt-1 block text-xs text-navy/75">{stamp(row.createdAt)}</span></span>
          </button>
        </li>)}
      </ul> : !error && <p className="p-8 text-center text-sm">Belum ada pendaftar yang cocok.</p>}
    </section>
    {cursor && <Button variant="outline-navy" loading={loading} onClick={() => setPage(cursor)}>Muat lebih banyak</Button>}
    <Sheet open={Boolean(selected)} onOpenChange={(open) => { if (!open && !saving) setSelected(null); }}>
      <SheetContent className="w-full max-w-none overflow-y-auto bg-cream px-5 py-7 sm:w-[min(100%,42rem)] sm:max-w-none sm:px-8">
        {selected && <div className="space-y-6">
          <div className="border-b border-gold pb-4 pr-8">
            <SheetTitle className="break-words font-serif text-2xl">{selected.courseTitle}</SheetTitle>
            <SheetDescription className="mt-1 text-navy/80">{typeLabel[selected.programType ?? "legacy"]} · {stamp(selected.createdAt)}</SheetDescription>
          </div>
          <div className="space-y-2">
            <h2 className="font-serif text-lg">Jawaban</h2>
            <dl className="divide-y divide-line">
              {!selected.formRevision && [["Nama", selected.name], ["Email", selected.email], ["Telepon", selected.phone], ["NIM", selected.nim], ["Kategori", selected.audience]].filter(([, value]) => value).map(([label, value]) =>
                <div key={label} className="grid gap-1 py-2 text-sm sm:grid-cols-[40%_minmax(0,1fr)]"><dt className="text-navy/75">{label}</dt><dd className="break-words">{value}</dd></div>)}
              {answers.map(({ key, label, value }) => <div key={key} className="grid gap-1 py-2 text-sm sm:grid-cols-[40%_minmax(0,1fr)]"><dt className="text-navy/75">{label}</dt><dd className="whitespace-pre-wrap break-words">{answerText(value)}</dd></div>)}
            </dl>
          </div>
          {(selected.files?.length > 0 || legacyFiles.length > 0) && <div className="space-y-2">
            <h2 className="font-serif text-lg">Berkas</h2>
            <ul className="space-y-2 text-sm">
              {selected.files?.map((file) => <li key={file.id}><a className="break-all font-semibold text-maroon underline underline-offset-4" href={`/api/course-registrations/${selected.id}/files/${file.id}`}>{file.name}</a></li>)}
              {legacyFiles.map((file, index) => <li key={index}><a className="break-all font-semibold text-maroon underline underline-offset-4" target="_blank" rel="noopener noreferrer"
                href={`/api/registration-documents/${selected.id}?target=course&index=${index}&download=1`}>{file.name || "Berkas"}</a></li>)}
            </ul>
          </div>}
          <form onSubmit={save} className="space-y-4 border-t border-line pt-5">
            {detailError && <Banner variant="danger">{detailError}</Banner>}
            <label className="block space-y-1.5 text-sm font-semibold">Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })} className={selectClass}>
              {REGISTRATION_STATUSES.map((key) => <option key={key} value={key}>{statusLabel[key]}</option>)}
            </select></label>
            <label className="block space-y-1.5 text-sm font-semibold">Catatan admin<Textarea value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} rows={3} maxLength={1500} /></label>
            <Button type="submit" variant="maroon" loading={saving}>Simpan perubahan</Button>
          </form>
        </div>}
      </SheetContent>
    </Sheet>
  </div>;
}
