import { Skeleton } from "@/components/ui/loader";

export default function RegistrationLoading() {
  return <main className="kampus grid min-h-dvh grid-rows-[auto_1fr] bg-cream lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.55fr)] lg:grid-rows-1" aria-label="Memuat formulir" aria-busy="true">
    <div className="bg-maroon px-6 py-12 sm:px-12"><Skeleton className="h-12 max-w-72 bg-white/15" /></div>
    <div className="mx-auto w-full max-w-2xl space-y-8 p-8 lg:p-16">
      {[1, 2, 3].map((row) => <div key={row} className="space-y-3"><Skeleton className="h-4 w-40" /><Skeleton className="h-11 w-full" /></div>)}
    </div>
  </main>;
}
