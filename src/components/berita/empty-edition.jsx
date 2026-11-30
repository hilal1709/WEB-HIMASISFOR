"use client";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { wartaText } from "@/lib/warta-config";
import { useWarta } from "./warta-provider";

/** Kosong: Lottie `empty-news` + tombol lepas filter. */
export function EmptyEdition({ what }) {
  const { query, category, setRawQuery, pickCategory, config } = useWarta();
  const { search, rubrics } = config;
  const filtering = Boolean(query || category);
  const rubric = rubrics[what];
  return (
    <div className="flex flex-col items-center py-14 text-center">
      {search.illustration && <LottieIllustration src={search.illustration} className="w-36" />}
      <p className="mt-3 font-serif text-xl text-navy">{wartaText(filtering ? rubric.filtered : rubric.empty, { rubrik: rubric.label.toLocaleLowerCase("id") })}</p>
      <p className="mt-1 max-w-sm text-sm text-text/55">{filtering ? search.filteredText : search.emptyText}</p>
      {(query || category) && (
        <button
          type="button"
          onClick={() => {
            setRawQuery("");
            if (category) pickCategory(category);
          }}
          className="u-gold mt-4 text-sm font-semibold text-maroon"
        >
          {search.reset}
        </button>
      )}
    </div>
  );
}
