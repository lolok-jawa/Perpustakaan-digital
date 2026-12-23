"use client";

import { useRouter } from "next/navigation";
import { ChevronLeftGlyph } from "./icons";
import { cn } from "@/lib/format";

export default function BackButton({
  className,
  fallbackHref = "/",
}: {
  className?: string;
  fallbackHref?: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label="Kembali"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallbackHref);
      }}
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-maroon shadow-sm transition-transform active:scale-95",
        className,
      )}
    >
      <ChevronLeftGlyph className="h-[18px] w-[18px]" />
    </button>
  );
}
