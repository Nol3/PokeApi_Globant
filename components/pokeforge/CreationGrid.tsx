"use client";

import type { ReactNode } from "react";
import type { CreationView } from "@/lib/shared/types";
import { TcgCard } from "./TcgCard";

interface CreationGridProps {
  items: CreationView[];
  loading?: boolean;
  onOpen: (creation: CreationView) => void;
  empty?: ReactNode;
}

export function CreationGrid({ items, loading = false, onOpen, empty }: CreationGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4" aria-hidden>
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[63/88] animate-pulse rounded-[1.5rem] border border-white/[0.06] bg-white/[0.03]"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return empty ? <>{empty}</> : null;
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          data-testid="creation-tile"
          onClick={() => onOpen(item)}
          className="group block w-full rounded-[1.6rem] text-left transition-transform duration-300 will-change-transform hover:-translate-y-1.5"
        >
          <TcgCard creation={item} imageSizes="(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw" />
        </button>
      ))}
    </div>
  );
}
