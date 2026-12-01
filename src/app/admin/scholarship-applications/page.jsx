"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { Field } from "@/components/beasiswa-cms/fields";
import { answerText, legacyDocumentsFor, responsesFor } from "@/lib/bootcamp-cms/registrations";
import { cn } from "@/lib/utils";

const statuses = [["baru", "Baru"], ["diverifikasi", "Diverifikasi"], ["dihubungi", "Dihubungi"], ["selesai", "Selesai"], ["ditolak", "Ditolak"]];
const statusLabel = Object.fromEntries(statuses);
const timestamp = (value) => new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const legacyColumns = [
  ["name", "Nama"], ["applicantType", "Status pendaftar"], ["email", "Email"], ["phone", "Telepon"], ["nim", "NIM"],
  ["semester", "Semester"], ["ipk", "IPK"], ["income", "Penghasilan orang tua"], ["school", "Asal sekolah"],
  ["graduationYear", "Tahun lulus"], ["reportScore", "Nilai rapor"], ["admissionStatus", "Status penerimaan"], ["notes", "Catatan pendaftar"],
];
const hasValue = (value) => value != null && value !== "" && (!Array.isArray(value) || value.length > 0);

function ResponseDetail({ row, onUpdate }) {
  const toast = useToast();
  const [status, setStatus] = useState(row.status);
  const [note, setNote] = useState(row.staffNote ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const documents = legacyDocumentsFor(row);
  const custom = responsesFor(row);
  const rows = row.formRevision ? custom : [
    ...legacyColumns.map(([key, label]) => ({ key, label, value: row[key] })),
    ...custom.filter((item) => !legacyColumns.some(([key]) => key === item.key && hasValue(row[key]))),
  ];
  const files = row.files ?? [];
  const unsorted = files.filter((file) => !rows.some((item) => item.key === file.questionKey));
  const shown = rows.filter((item) => hasValue(item.value) || files.some((file) => file.questionKey === item.key));
  const fileLink = (file) => (
    <a key={file.id} href={`/api/scholarship-applications/${row.id}/files/${file.id}`} className="u-gold break-all text-sm font-semibold text-maroon">{file.name}</a>
  );

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/scholarship-applications/${row.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, note }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) throw new Error(json.error || "Status gagal disimpan.");
      setNote(json.data.staffNote ?? "");
      onUpdate(json.data, row.status);
      toast.success("Tinjauan tersimpan", { appearance: "beasiswa" });
    } catch (failure) {
      setError(failure.message || "Status gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  return <section className="min-w-0 space-y-5 border border-line bg-white p-5 sm:p-6" aria-labelledby="beasiswa-entry">
    <header className="border-b border-line pb-4">
      <h2 id="beasiswa-entry" className="break-words font-serif text-2xl text-navy">{row.name || `Pendaftaran #${row.id}`}</h2>
      <p className="mt-1 break-words text-sm text-navy/75">{row.scholarshipName} · {timestamp(row.createdAt)} WIB</p>
    </header>
    {shown.length > 0 ? <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {shown.map(({ key, label, value }, index) => {
        const attached = files.filter((file) => file.questionKey === key);
        return <div key={`${key}-${index}`} className="min-w-0">
          <dt className="break-words text-sm font-semibold text-navy/75">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{attached.length ? <div className="grid gap-1">{attached.map(fileLink)}</div> : answerText(value)}</dd>
        </div>;
      })}
    </dl> : <p className="text-sm text-navy/75">Pendaftar mengirim formulir tanpa jawaban.</p>}
    {(documents.length > 0 || unsorted.length > 0) && <div className="space-y-2 border-t border-line pt-4">
      <h3 className="text-sm font-semibold">Berkas</h3>
      {unsorted.map(fileLink)}
      {documents.map((document, i) => <a key={i} target="_blank" rel="noreferrer" href={`/api/registration-documents/${row.id}?target=scholarship&index=${i}&download=1`}
        className="u-gold block break-all text-sm font-semibold text-maroon">{document.name || `Berkas ${i + 1}`}</a>)}
    </div>}
    <form onSubmit={save} className="space-y-4 border-t border-line pt-4">
      {error && <Banner variant="danger" className="border-l">{error}</Banner>}
      <Field label="Status" options={statuses} value={status} onChange={setStatus} />
      <label className="block space-y-1.5 text-sm font-semibold">Catatan admin
        <Textarea rows={3} maxLength={1500} value={note} onChange={(event) => setNote(event.target.value)} className="mt-1.5" />
      </label>
      <Button type="submit" variant="maroon" loading={saving} disabled={status === row.status && note === (row.staffNote ?? "")}>Simpan tinjauan</Button>
    </form>
  </section>;
}

export default function ScholarshipApplicationsPage() {
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [programs, setPrograms] = useState([]);
  const [filter, setFilter] = useState("");
  const [program, setProgram] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const active = rows.find((row) => row.id === activeId) ?? null;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 220);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async (next, signal) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ ...(filter ? { status: filter } : {}), ...(program ? { program } : {}), ...(query ? { q: query } : {}), ...(next ? { cursor: next } : {}) });
    try {
      const response = await fetch(`/api/scholarship-applications?${params}`, { cache: "no-store", signal });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Pendaftar gagal dimuat.");
      setRows((current) => next ? [...current, ...result.data.filter((row) => !current.some((previous) => previous.id === row.id))] : result.data);
      setCounts(result.counts);
      setPrograms(result.programs);
      setCursor(result.nextCursor);
    } catch (failure) {
      if (failure.name !== "AbortError") setError(failure.message || "Pendaftar gagal dimuat.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [filter, program, query]);

  useEffect(() => {
    const controller = new AbortController();
    setRows([]);
    setCursor(null);
    load(null, controller.signal);
    return () => controller.abort();
  }, [load]);

  const updated = (patch, previous) => {
    setRows((current) => current.map((row) => row.id === patch.id ? { ...row, ...patch } : row).filter((row) => !filter || row.status === filter));
    if (patch.status !== previous) setCounts((current) => ({ ...current, [previous]: Math.max(0, (current[previous] ?? 0) - 1), [patch.status]: (current[patch.status] ?? 0) + 1 }));
  };

  return (
    <div className="mx-auto max-w-[90rem] space-y-5 text-navy">
      <header className="flex flex-wrap items-end justify-between gap-4 border-y border-line border-t-maroon bg-cream p-5 sm:p-7">
        <h1 className="font-serif text-3xl leading-tight text-maroon sm:text-4xl">Pendaftar Beasiswa</h1>
        <Link href="/admin/beasiswa" className="u-gold text-sm font-semibold text-maroon">Kembali ke CMS</Link>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm font-semibold">Cari pendaftar
          <Input type="search" className="mt-1.5 bg-white" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nama, email, atau beasiswa" />
        </label>
        <Field label="Program" value={program} onChange={setProgram} options={[["", "Semua program"], ...programs.map((item) => [item.scholarshipSlug, item.scholarshipName])]} />
      </div>
      <div className="flex flex-wrap gap-2 border-b border-line pb-2" role="group" aria-label="Status pendaftar">
        {[["", "Semua"], ...statuses].map(([key, label]) => <Button key={key} type="button" size="sm" variant={filter === key ? "maroon" : "ghost"} aria-pressed={filter === key} onClick={() => setFilter(key)}>
          {label} <span className="tabular-nums opacity-80">{key ? counts[key] ?? 0 : Object.values(counts).reduce((sum, value) => sum + value, 0)}</span>
        </Button>)}
      </div>
      {error && <Banner variant="danger" className="border-l" action={<Button size="sm" variant="outline-navy" type="button" disabled={loading} onClick={() => load(null)}>Muat ulang</Button>}>{error}</Banner>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="min-w-0 border border-line bg-white">
          {!rows.length && !error && <p className="p-5 text-sm text-navy/75" role="status">{loading ? "Memuat pendaftar…" : "Belum ada pendaftar untuk filter ini."}</p>}
          <ul className="divide-y divide-line">
            {rows.map((row) => <li key={row.id}>
              <button type="button" aria-pressed={activeId === row.id} onClick={() => setActiveId(row.id)}
                className={cn("block w-full border-l px-4 py-3 text-left outline-offset-[-2px] transition-colors hover:bg-cream/75 focus-visible:outline-2 focus-visible:outline-maroon", activeId === row.id ? "border-maroon bg-cream" : "border-transparent")}>
                <span className="block break-words text-sm font-semibold">{row.name || `Pendaftaran #${row.id}`}</span>
                <span className="mt-0.5 block break-words text-xs text-navy/75">{row.scholarshipName} · {statusLabel[row.status] ?? row.status}</span>
                <span className="mt-1 block text-xs text-navy/70">{timestamp(row.createdAt)} WIB</span>
              </button>
            </li>)}
          </ul>
          {cursor && <div className="border-t border-line p-3"><Button type="button" variant="outline-navy" size="sm" loading={loading} onClick={() => load(cursor)}>Muat pendaftar berikutnya</Button></div>}
        </div>
        {active ? <ResponseDetail key={active.id} row={active} onUpdate={updated} /> : <p className="p-5 text-sm text-navy/75">Pilih pendaftar untuk meninjau jawaban.</p>}
      </div>
    </div>
  );
}
