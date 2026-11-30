"use client";
import { Fragment } from "react";
import { PlaceholderTag } from "@/components/home/shared";
import { fmtDate } from "@/lib/layanan-content";
import { useLayanan } from "./layanan-provider";

export function LayananSample(props) {
  const { copy } = useLayanan();
  return copy.halaman.contoh ? <PlaceholderTag {...props}>{copy.halaman.contoh}</PlaceholderTag> : null;
}

export function LayananDate({ template, date, className }) {
  return template.split("{tanggal}").map((part, index) => (
    <Fragment key={index}>{index > 0 && <strong className={className}>{fmtDate(date)}</strong>}{part}</Fragment>
  ));
}
