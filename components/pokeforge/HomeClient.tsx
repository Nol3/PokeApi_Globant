"use client";

import { useCallback, useEffect, useState } from "react";
import { Layers, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { CardEditorModal } from "./CardEditorModal";
import { CardModal } from "./CardModal";
import { CardSkeleton, SKELETON_STEPS } from "./CardSkeleton";
import { CollectionSection } from "./CollectionSection";
import { CreationActions } from "./CreationActions";
import { CreationForm, type CreationFormPrefill } from "./CreationForm";
import { DailySection } from "./DailySection";
import { ExploreSection } from "./ExploreSection";
import { SetStudio } from "./SetStudio";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TcgCard } from "./TcgCard";
import { useI18n } from "./I18nProvider";
import { useToast } from "./ToastProvider";
import { rememberEditToken } from "@/lib/edit-tokens";
import { EXAMPLE_CREATIONS } from "@/lib/examples";
import { FRAME_META, TYPE_THEMES, type CardFrame, type PokemonType } from "@/lib/shared/pokemon";
import type { CreationView } from "@/lib/shared/types";
import type { GenerateRequest } from "@/lib/validation";

export interface HomeInitialPrefill extends CreationFormPrefill {
  remixOf?: string;
}

export default function HomeClient({ initialPrefill }: { initialPrefill?: HomeInitialPrefill }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [creation, setCreation] = useState<CreationView>(EXAMPLE_CREATIONS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<{ type: PokemonType; frame: CardFrame }>({
    type: EXAMPLE_CREATIONS[0].type,
    frame: EXAMPLE_CREATIONS[0].frame,
  });
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<CreationView | null>(null);
  const [editing, setEditing] = useState<CreationView | null>(null);
  const [prefill, setPrefill] = useState<CreationFormPrefill | null>(initialPrefill ?? null);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!initialPrefill) return;
    const timer = window.setTimeout(() => {
      document.getElementById("estudio-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [initialPrefill]);

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setStepIndex((current) => (current + 1) % SKELETON_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const handleDraftChange = useCallback((next: { type: PokemonType; frame: CardFrame }) => {
    setDraft((previous) =>
      previous.type === next.type && previous.frame === next.frame ? previous : next,
    );
  }, []);

  const handleGenerate = async (values: GenerateRequest) => {
    if (isGenerating) return;
    setStepIndex(0);
    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        creation?: CreationView;
        editToken?: string;
        error?: string;
      };
      if (!response.ok || !payload.creation) {
        throw new Error(
          t(payload.error || "No se pudo forjar la criatura. Inténtalo de nuevo."),
        );
      }
      if (payload.editToken) rememberEditToken(payload.creation.id, payload.editToken);
      setCreation(payload.creation);
      setVersion((value) => value + 1);
      toast({
        title: t("¡Criatura forjada!"),
        description: t("{name} ya tiene su carta. Pulsa el corazón para guardarla en tu colección.", {
          name: payload.creation.name,
        }),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo forjar la criatura"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo en unos segundos."),
        variant: "error",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUseExample = (example: CreationView) => {
    setPrefill({
      values: {
        name: example.name,
        description: example.description,
        type: example.type,
        style: example.style,
        frame: example.frame,
      },
      token: Date.now(),
    });
    setSelected(null);
    window.setTimeout(() => {
      document.getElementById("estudio")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 30);
  };

  const handleSelectedUpdate = (patch: Partial<CreationView>) => {
    setSelected((current) => {
      if (!current) return current;
      if (current.id === creation.id) {
        setCreation((existing) => ({ ...existing, ...patch }));
      }
      return { ...current, ...patch };
    });
    setEditing((current) =>
      current && current.id === (patch.id ?? current.id) ? { ...current, ...patch } : current,
    );
  };

  const handleEdited = (updated: CreationView) => {
    setEditing(null);
    setCreation((current) => (current.id === updated.id ? updated : current));
    setSelected((current) => (current && current.id === updated.id ? updated : current));
    setVersion((value) => value + 1);
  };

  const stageTheme = TYPE_THEMES[isGenerating ? draft.type : creation.type];
  const promptDetailsId = `prompt-${creation.id}`;
  const providerLabel = (item: CreationView) => {
    if (item.provider === "demo") return t("Modo demo · ilustración vectorial procedural");
    const brand = item.provider === "flux2" ? "FLUX.2" : "Nano Banana";
    const seconds = item.latencyMs > 0 ? ` · ${(item.latencyMs / 1000).toFixed(1)} s` : "";
    return `${brand} · ${item.model}${seconds}`;
  };

  return (
    <div className="site-bg relative min-h-screen">
      <div className="grid-noise pointer-events-none absolute inset-x-0 top-0 h-[760px]" aria-hidden />
      <SiteHeader />

      <main className="relative">
        <section id="estudio" className="section-shell scroll-mt-24 pb-20 pt-9 sm:pt-12">
          {/* Hero */}
          <div className="mx-auto max-w-3xl text-center">
            <span className="chip border-fuchsia-300/20 text-fuchsia-100">
              <Sparkles size={12} className="text-amber-300" aria-hidden />
              {t("Creador de criaturas · Cartas TCG generativas")}
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[56px]">
              {t("Forja criaturas que")} <span className="text-rainbow">{t("aún no existen")}</span>.
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t("Describe tu criatura, elige su tipo y acabado, y PokéForge la ilustra con IA, le asigna PS, habilidad y ataques, y la convierte en una carta TCG coleccionable con holo interactivo.")}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {[
                t("FLUX.2 · Nano Banana"),
                t("Foto → criatura"),
                t("18 tipos · 4 acabados"),
                t("Sets de 4 · impresión 300 DPI"),
                t("Sobre diario y misiones"),
                t("Colección con GitHub"),
              ].map((label) => (
                <span key={label} className="chip">
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Estudio */}
          <div className="mt-8 grid items-start gap-6 lg:mt-10 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-8 xl:gap-10">
            <div id="estudio-form" className="glass scroll-mt-24 rounded-3xl p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden />
                    {t("Estudio de creación")}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-white">
                    {t("Diseña tu criatura")}
                  </h2>
                </div>
                {initialPrefill?.remixOf ? (
                  <span className="chip flex-shrink-0 border-fuchsia-300/25 text-fuchsia-100" data-testid="remix-chip">
                    <RefreshCw size={11} aria-hidden />
                    {t("Remix de {name}", { name: initialPrefill.remixOf })}
                  </span>
                ) : (
                  <span className="chip hidden flex-shrink-0 sm:inline-flex">
                    <Sparkles size={12} aria-hidden className="text-amber-300" />
                    {t("10 ideas")}
                  </span>
                )}
              </div>
              <CreationForm
                key={prefill?.token ?? "creation-form"}
                initialValues={prefill?.values}
                onSubmit={handleGenerate}
                isLoading={isGenerating}
                onDraftChange={handleDraftChange}
              />
            </div>

            {/* Vista previa */}
            <div className="lg:sticky lg:top-24">
              <div
                className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-[#080d1a]/75 p-5 shadow-2xl shadow-black/40 sm:p-7"
                style={{
                  backgroundImage: `radial-gradient(62% 46% at 50% 28%, color-mix(in srgb, ${stageTheme.base} 24%, transparent), transparent 72%)`,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                    <Layers size={13} aria-hidden />
                    {t("Vista previa")}
                  </p>
                  {isGenerating ? (
                    <span className="chip border-fuchsia-300/25 text-fuchsia-100">
                      <Loader2 size={12} className="animate-spin" aria-hidden />
                      {t("Generando")}
                    </span>
                  ) : creation.isExample ? (
                    <span className="chip border-amber-300/25 text-amber-100">{t("Ejemplo")}</span>
                  ) : (
                    <span className="chip border-emerald-300/25 text-emerald-100">
                      {t("Tu criatura")}
                    </span>
                  )}
                </div>

                <div className="mx-auto mt-4 w-full max-w-[420px]">
                  {isGenerating ? (
                    <CardSkeleton type={draft.type} frame={draft.frame} stepIndex={stepIndex} />
                  ) : (
                    <div key={creation.id} className="animate-pop">
                      <TcgCard
                        creation={creation}
                        interactive
                        priority
                        imageSizes="(min-width: 1024px) 420px, (min-width: 640px) 55vw, 80vw"
                      />
                    </div>
                  )}
                </div>

                {!isGenerating ? (
                  <div className="mt-6 space-y-4">
                    {creation.isExample ? (
                      <div className="space-y-2 text-center">
                        <p className="text-xs leading-relaxed text-slate-400">
                          {t("Carta de ejemplo. Describe tu criatura y pulsa")}{" "}
                          <span className="font-semibold text-slate-200">{t("Forjar criatura")}</span>{" "}
                          {t("para crear la tuya.")}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {t("También puedes descargar este ejemplo para probar el export en alta resolución.")}
                        </p>
                        <div className="flex justify-center pt-1">
                          <CreationActions
                            creation={creation}
                            onUpdate={() => undefined}
                            onEdit={setEditing}
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <CreationActions
                          creation={creation}
                          onUpdate={(patch) =>
                            setCreation((current) =>
                              current.id === creation.id ? { ...current, ...patch } : current,
                            )
                          }
                          onMutated={() => setVersion((value) => value + 1)}
                          onEdit={setEditing}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                background: creation.provider === "demo" ? "#fbbf24" : "#34d399",
                              }}
                              aria-hidden
                            />
                            {providerLabel(creation)}
                          </span>
                          <span>
                            {t(FRAME_META[creation.frame].label)} · {creation.creature.setCode}
                          </span>
                        </div>

                        {creation.provider === "demo" ? (
                          <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-100/80">
                            {t("Modo demo activo: la ilustración es vectorial procedural. Añade")}{" "}
                            <code className="rounded bg-black/30 px-1">BFL_API_KEY</code>{" "}
                            {t("o")}{" "}
                            <code className="rounded bg-black/30 px-1">GEMINI_API_KEY</code>{" "}
                            {t("en el servidor para generar con FLUX.2 o Nano Banana.")}
                          </p>
                        ) : null}

                        <details className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs text-slate-400">
                          <summary
                            aria-controls={promptDetailsId}
                            className="cursor-pointer list-none select-none font-medium text-slate-300 transition hover:text-white"
                          >
                            {t("Ver prompt enriquecido que recibió el modelo")}
                          </summary>
                          <p
                            id={promptDetailsId}
                            className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-slate-400"
                          >
                            {creation.prompt}
                          </p>
                        </details>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <CollectionSection version={version} onOpen={setSelected} />
        <SetStudio onOpen={setSelected} onCreated={() => setVersion((value) => value + 1)} />
        <DailySection
          version={version}
          onOpen={setSelected}
          onOpened={() => setVersion((value) => value + 1)}
        />
        <ExploreSection version={version} onOpen={setSelected} />
      </main>

      <SiteFooter />

      {selected ? (
        <CardModal
          creation={selected}
          onClose={() => setSelected(null)}
          onUpdate={handleSelectedUpdate}
          onMutated={() => setVersion((value) => value + 1)}
          onUseExample={handleUseExample}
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
