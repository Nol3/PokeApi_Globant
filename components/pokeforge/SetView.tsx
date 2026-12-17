"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Layers, Link2, Loader2 } from "lucide-react";
import { downloadBlob, slugify } from "@/lib/download";
import type { CreationView } from "@/lib/shared/types";
import { CardEditorModal } from "./CardEditorModal";
import { CardModal } from "./CardModal";
import { CreationGrid } from "./CreationGrid";
import { useI18n } from "./I18nProvider";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useToast } from "./ToastProvider";

interface SetViewProps {
  setId: string;
  setName: string;
  creations: CreationView[];
}

export function SetView({ setId, setName, creations: initial }: SetViewProps) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<CreationView | null>(null);
  const [editing, setEditing] = useState<CreationView | null>(null);
  const [zipping, setZipping] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const updateItem = (patch: Partial<CreationView>) => {
    if (!patch.id) return;
    setItems((current) =>
      current.map((item) => (item.id === patch.id ? { ...item, ...patch } : item)),
    );
    setSelected((current) => (current && current.id === patch.id ? { ...current, ...patch } : current));
  };

  const handleEdited = (updated: CreationView) => {
    setEditing(null);
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setSelected((current) => (current && current.id === updated.id ? updated : current));
  };

  const handleDownloadZip = async () => {
    if (zipping) return;
    setZipping(true);
    setProgress({ done: 0, total: items.length });
    try {
      const { buildSetZip } = await import("@/lib/set-export");
      const blob = await buildSetZip(setName, items, (done, total) => setProgress({ done, total }), locale);
      downloadBlob(blob, `set-${slugify(setName) || "pokeforge"}.zip`);
      toast({
        title: t("Set descargado"),
        description: t("{count} cartas PNG + ilustraciones + set.json en un ZIP.", { count: items.length }),
        variant: "success",
      });
    } catch (reason) {
      toast({
        title: t("No se pudo exportar el set"),
        description: reason instanceof Error ? reason.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setZipping(false);
      setProgress(null);
    }
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/s/${setId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: t("Enlace del set copiado"), description: url, variant: "success" });
    } catch {
      toast({ title: t("Copia el enlace manualmente"), description: url, variant: "info" });
    }
  };

  return (
    <div className="site-bg min-h-screen">
      <SiteHeader />
      <main className="section-shell py-10 sm:py-14">
        <Link
          href="/#sets"
          className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden />
          {t("Volver a los sets")}
        </Link>

        <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">
              <Layers size={13} aria-hidden />
              {t("Set forjado con PokéForge AI")}
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              {setName}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {t("{count} criaturas originales · numeración 001–{last} · mismo estilo y acabado", {
                count: items.length,
                last: String(items.length).padStart(3, "0"),
              })}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
              {items.map((item) => (
                <span key={item.id} className="chip">
                  {String((item.set?.index ?? 0) + 1).padStart(3, "0")} · {item.name}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="download-set-page"
              onClick={handleDownloadZip}
              disabled={zipping}
              className="btn-primary px-4"
            >
              {zipping ? (
                <Loader2 size={16} className="animate-spin" aria-hidden />
              ) : (
                <Download size={16} aria-hidden />
              )}
              {zipping && progress
                ? t("Renderizando {done}/{total}…", { done: progress.done, total: progress.total })
                : t("Descargar set (ZIP)")}
            </button>
            <button type="button" onClick={handleCopyLink} className="btn-ghost px-3.5">
              <Link2 size={15} aria-hidden />
              {t("Copiar enlace")}
            </button>
          </div>
        </div>

        <div className="mt-8">
          <CreationGrid items={items} onOpen={setSelected} />
        </div>

        <div className="glass mt-10 flex flex-col items-start gap-3 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {t("¿Te gusta este set? Forja el tuyo")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              {t("Un tema, cuatro criaturas y un ZIP con todas las cartas listas para compartir.")}
            </p>
          </div>
          <Link href="/#sets" className="btn-primary">
            {t("Crear mi set")}
          </Link>
        </div>
      </main>
      <SiteFooter />

      {selected ? (
        <CardModal
          creation={selected}
          onClose={() => setSelected(null)}
          onUpdate={updateItem}
          onEdit={setEditing}
        />
      ) : null}
      {editing ? (
        <CardEditorModal
          creation={editing}
          onClose={() => setEditing(null)}
          onSaved={handleEdited}
        />
      ) : null}
    </div>
  );
}
