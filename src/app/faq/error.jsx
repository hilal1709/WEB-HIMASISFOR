"use client";

import { Button } from "@/components/ui/button";

export default function FaqError({ reset }) {
  return (
    <main className="kampus grid min-h-dvh place-content-center gap-4 bg-cream px-6 text-center text-navy">
      <h1 className="font-serif text-3xl">FAQ belum bisa dimuat</h1>
      <Button type="button" variant="maroon" className="mx-auto" onClick={reset}>Coba lagi</Button>
    </main>
  );
}
