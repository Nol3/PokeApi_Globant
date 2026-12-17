"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Boxes,
  Download,
  Layers,
  Link2,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { firstIssueMessage, setGenerateSchema } from "@/lib/validation";
import {
  CARD_FRAMES,
  CREATURE_STYLES,
  FRAME_META,
  STYLE_META,
  type CardFrame,
  type CreatureStyle,
} from "@/lib/shared/pokemon";
import type { CreationView, SetGenerateResponse } from "@/lib/shared/types";
import { downloadBlob, slugify } from "@/lib/download";
import { useI18n } from "./I18nProvider";
import { rememberEditTokens } from "@/lib/edit-tokens";
import { CreationGrid } from "./CreationGrid";
import { useToast } from "./ToastProvider";

interface SetStudioProps {
  onOpen: (creation: CreationView) => void;
  onCreated: () => void;
}

const EXAMPLES = [
  { theme: "espíritus del bosque de otoño", setName: "Guardianes del Roble" },
  { theme: "dragones de tormenta sobre islas flotantes", setName: "Cielos Furiosos" },
  { theme: "criaturas de neón de una ciudad lluviosa", setName: "Distrito Neón" },
];

export function SetStudio({ onOpen, onCreated }: SetStudioProps) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const [theme, setTheme] = useState("");
  const [setName, setSetName] = useState("");
  const [style, setStyle] = useState<CreatureStyle>("mystical");
  const [frame, setFrame] = useState<CardFrame>("illustration-rare");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    set: { id: string; name: string; size: number };
    creations: CreationView[];
  } | null>(null);
  const [zipping, setZipping] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const applyExample = (example: { theme: string; setName: string }) => {
    setTheme(t(example.theme));
    setSetName(t(example.setName));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const parsed = setGenerateSchema.safeParse({ theme, setName, style, frame });
    if (!parsed.success) {
      setError(t(firstIssueMessage(parsed.error)));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/sets/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json().catch(() => ({}))) as Partial<SetGenerateResponse> & {
        error?: string;
      };
      if (!response.ok || !payload.creations || !payload.set) {
        throw new Error(t(payload.error || "No se pudo forjar el set. Inténtalo de nuevo."));
      }
      if (payload.editTokens) rememberEditTokens(payload.editTokens);
      setResult({ set: payload.set, creations: payload.creations });
      onCreated();
      toast({
        title: t("Set «{name}» forjado", { name: payload.set.name }),
        description: t("{count} cartas listas. Descarga el ZIP o abre cada carta.", {
          count: payload.creations.length,
        }),
        variant: "success",
      });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : t("Inténtalo de nuevo.");
      setError(message);
      toast({ title: t("No se pudo forjar el set"), description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!result || zipping) return;
    setZipping(true);
    setProgress({ done: 0, total: result.creations.length });
    try {
      const { buildSetZip } = await import("@/lib/set-export");
      const blob = await buildSetZip(
        result.set.name,
        result.creations,
        (done, total) => setProgress({ done, total }),
        locale,
      );
      downloadBlob(blob, `set-${slugify(result.set.name) || "pokeforge"}.zip`);
      toast({
        title: t("Set descargado"),
        description: t("{count} cartas PNG + ilustraciones + set.json en un ZIP.", {
          count: result.creations.length,
        }),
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

  const handleCopySetLink = async () => {
    if (!result) return;
    const url = `${window.location.origin}/s/${result.set.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: t("Enlace del set copiado"), description: url, variant: "success" });
    } catch {
      toast({
        title: t("No se pudo copiar el enlace"),
        description: url,
        variant: "info",
      });
    }
  };

  return (
    <section id="sets" className="section-shell scroll-mt-24 border-t border-white/[0.06] py-20">
      <div className="max-w-2xl">
        <p className="eyebrow">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden />
          {t("02 — Sets")}
        </p>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {t("Un tema, cuatro cartas, un set completo")}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
          {t("Describe una idea y PokéForge inventa cuatro criaturas originales con el mismo estilo y acabado, numeradas 001–004. Descarga el set en ZIP con las cartas en PNG, las ilustraciones y la ficha de cada criatura.")}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-3xl p-5 sm:p-6" noValidate>
          <div>
            <label htmlFor="set-theme" className="mb-1.5 block text-sm font-semibold text-slate-100">
              {t("Tema del set")}
            </label>
            <textarea
              id="set-theme"
              rows={2}
              className={cn("field resize-none", error && "field-error")}
              placeholder={t("Ej.: espíritus del bosque de otoño")}
              maxLength={160}
              value={theme}
              onChange={(event) => {
                setTheme(event.target.value);
                if (error) setError(null);
              }}
            />
          </div>
          <div>
            <label htmlFor="set-name" className="mb-1.5 block text-sm font-semibold text-slate-100">
              {t("Nombre del set")}
            </label>
            <input
              id="set-name"
              className="field"
              placeholder={t("Ej.: Guardianes del Roble")}
              maxLength={32}
              autoComplete="off"
              value={setName}
              onChange={(event) => {
                setSetName(event.target.value);
                if (error) setError(null);
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="set-style" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("Estilo (común al set)")}
              </label>
              <select
                id="set-style"
                className="field"
                value={style}
                onChange={(event) => setStyle(event.target.value as CreatureStyle)}
              >
                {CREATURE_STYLES.map((key) => (
                  <option key={key} value={key} className="bg-[#0b1120]">
                    {t(STYLE_META[key].label)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-frame" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("Acabado (común al set)")}
              </label>
              <select
                id="set-frame"
                className="field"
                value={frame}
                onChange={(event) => setFrame(event.target.value as CardFrame)}
              >
                {CARD_FRAMES.map((key) => (
                  <option key={key} value={key} className="bg-[#0b1120]">
                    {t(FRAME_META[key].label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-[0.16em] text-slate-500">
              {t("Inspírate")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((example) => (
                <button
                  key={example.setName}
                  type="button"
                  onClick={() => applyExample(example)}
                  disabled={loading}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-amber-300/40 hover:bg-amber-300/[0.08] hover:text-amber-100 disabled:opacity-50"
                >
                  {t(example.setName)}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
              {t(error)}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="forge-set-button"
            disabled={loading}
            className="btn-primary w-full py-3"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" aria-hidden />
            ) : (
              <Wand2 size={17} aria-hidden />
            )}
            {loading ? t("Forjando 4 cartas…") : t("Forjar set de 4 cartas")}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-slate-400">
            {t("Las 4 cartas comparten estilo, acabado y numeración. Sin cuenta puedes descargarlas.")}
          </p>
        </form>

        <div className="min-w-0">
          {loading ? (
            <div className="rounded-3xl border border-white/[0.07] bg-[#080d1a]/60 p-5 sm:p-6">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                <Loader2 size={14} className="animate-spin" aria-hidden />
                {t("Pintando el set: 4 criaturas originales…")}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4" aria-hidden>
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="aspect-[63/88] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]"
                  />
                ))}
              </div>
            </div>
          ) : result ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">
                    <Layers size={12} aria-hidden /> {t("Set forjado")}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    {result.set.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {t("{count} cartas · numeración 001–{last} · {frame}", {
                      count: result.creations.length,
                      last: String(result.creations.length).padStart(3, "0"),
                      frame: t(FRAME_META[result.creations[0]?.frame ?? frame].label),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="download-set"
                    onClick={handleDownloadZip}
                    disabled={zipping}
                    className="btn-primary px-3.5"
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
                  <button
                    type="button"
                    onClick={handleCopySetLink}
                    className="btn-ghost px-3.5"
                    aria-label={t("Copiar enlace del set")}
                  >
                    <Link2 size={15} aria-hidden />
                    {t("Enlace")}
                  </button>
                  <Link href={`/s/${result.set.id}`} className="btn-ghost px-3.5">
                    {t("Ver página")}
                  </Link>
                </div>
              </div>
              <CreationGrid items={result.creations} onOpen={onOpen} />
              <p className="text-[11px] leading-relaxed text-slate-500">
                {t("El ZIP incluye las 4 cartas en PNG (1260 × 1760), las ilustraciones originales y un")}{" "}
                <code className="rounded bg-black/30 px-1">set.json</code>{" "}
                {t("con la ficha de cada criatura. Para imprimir a tamaño real usa el «Paquete de impresión» de cada carta.")}
              </p>
              {result.creations.every((item) => !item.isExample) ? (
                <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Sparkles size={12} className="text-amber-300" aria-hidden />
                  {t("Abre cualquier carta para editarla, pedir otra ilustración u otra tirada.")}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-amber-200">
                <Boxes size={22} aria-hidden />
              </span>
              <div className="max-w-sm space-y-1.5">
                <h3 className="font-display text-xl font-bold text-white">{t("Tu mini-expansión en un clic")}</h3>
                <p className="text-sm leading-relaxed text-slate-400">
                  {t("Escribe un tema y un nombre de set. PokéForge reparte cuatro tipos distintos, inventa sus nombres y forja las cuatro cartas con el mismo acabado.")}
                </p>
              </div>
              <ol className="grid gap-1.5 text-left text-xs text-slate-400">
                <li>{t("1. Tema y nombre → 4 criaturas originales con ficha completa.")}</li>
                <li>{t("2. Descarga el set en ZIP o compártelo con su página pública.")}</li>
                <li>{t("3. Edita, varía e imprime cada carta a 300 DPI.")}</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
