"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CheckCircle2, Gift, Loader2, PackageOpen, Sparkles, Star, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { FRAME_META, type CardFrame } from "@/lib/shared/pokemon";
import type { CreationView } from "@/lib/shared/types";
import { PACK_ODDS, packTierById, type PackTierId } from "@/lib/pack";
import { MISSION_DEFS } from "@/lib/missions";
import { rememberEditToken } from "@/lib/edit-tokens";
import { useI18n } from "./I18nProvider";
import { TcgCard } from "./TcgCard";
import { useToast } from "./ToastProvider";

interface PackOddsItem {
  id: PackTierId;
  frame: CardFrame;
  stars: number;
  weight: number;
  percent: number;
}

interface PackState {
  openedToday: boolean;
  creation: CreationView | null;
  odds: PackOddsItem[];
}

interface MissionItem {
  id: string;
  progress: number;
  goal: number;
  done: boolean;
}

interface DailySectionProps {
  version: number;
  onOpen: (creation: CreationView) => void;
  onOpened: () => void;
}

export function DailySection({ version, onOpen, onOpened }: DailySectionProps) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const [pack, setPack] = useState<PackState | null>(null);
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "opening" | "revealing">("idle");
  const revealTimer = useRef<number | null>(null);
  const [reveal, setReveal] = useState<CreationView | null>(null);
  const [openedNow, setOpenedNow] = useState(false);
  const opening = phase === "opening";

  const load = useCallback(async () => {
    try {
      // En serie: la primera respuesta fija la cookie de invitado (pf_actor) y
      // las misiones deben calcularse para ese mismo actor.
      const packResponse = await fetch("/api/pack", { cache: "no-store" });
      if (packResponse.ok) {
        const data = (await packResponse.json()) as PackState;
        setPack(data);
      }
      const missionResponse = await fetch("/api/missions", { cache: "no-store" });
      if (missionResponse.ok) {
        const data = (await missionResponse.json()) as { missions?: MissionItem[] };
        setMissions(Array.isArray(data.missions) ? data.missions : []);
      }
      setLoadError(null);
    } catch {
      setLoadError(t("No se pudieron cargar el sobre diario y las misiones."));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial y refresco al cambiar la versión
    void load();
  }, [load, version]);

  useEffect(
    () => () => {
      if (revealTimer.current) window.clearTimeout(revealTimer.current);
    },
    [],
  );

  const tierLabel = (id: string) => {
    const tier = packTierById(id);
    return locale === "en" ? tier.labelEn : tier.label;
  };

  const handleOpen = async () => {
    if (phase !== "idle" || !pack || pack.openedToday) return;
    setPhase("opening");
    setLoadError(null);
    try {
      // Mantén al menos 1,4 s la animación de apertura para que la revelación se sienta deliberada.
      const [response] = await Promise.all([
        fetch("/api/pack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
      ]);
      const data = (await response.json().catch(() => ({}))) as {
        alreadyOpened?: boolean;
        creation?: CreationView;
        editToken?: string;
        tier?: string;
        error?: string;
      };
      if (!response.ok || !data.creation) {
        throw new Error(t(data.error || "No se pudo abrir el sobre. Inténtalo de nuevo."));
      }
      if (data.editToken) rememberEditToken(data.creation.id, data.editToken);
      setPack((current) =>
        current ? { ...current, openedToday: true, creation: data.creation ?? null } : current,
      );
      setReveal(data.creation);
      setOpenedNow(true);
      onOpened();
      setPhase("revealing");
      if (revealTimer.current) window.clearTimeout(revealTimer.current);
      revealTimer.current = window.setTimeout(() => setPhase("idle"), 1700);
      toast({
        title: t("¡Sobre abierto!"),
        description:
          data.tier
            ? t("Has obtenido {name} ({tier}).", {
                name: data.creation.name,
                tier: tierLabel(data.tier),
              })
            : t("Has obtenido {name}.", { name: data.creation.name }),
        variant: "success",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : t("Inténtalo de nuevo.");
      setLoadError(message);
      setPhase("idle");
      toast({ title: t("No se pudo abrir el sobre"), description: message, variant: "error" });
    }
  };

  const showcase = reveal ?? pack?.creation ?? null;
  const showcaseTier = showcase
    ? PACK_ODDS.find((odd) => odd.frame === showcase.frame) ?? null
    : null;
  const completed = missions.filter((mission) => mission.done).length;

  return (
    <section id="sobre" className="section-shell scroll-mt-24 border-t border-white/[0.06] py-20">
      <div className="max-w-2xl">
        <p className="eyebrow">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-300" aria-hidden />
          {t("03 — Sobre diario y misiones")}
        </p>
        <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {t("Una carta sorpresa al día y retos por coleccionar")}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
          {t("Abre tu sobre diario para conseguir una criatura con rareza aleatoria según probabilidades públicas, y completa misiones mientras forjas tu colección.")}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="glass rounded-3xl p-5 sm:p-6" aria-busy={loading}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">
                <Gift size={13} aria-hidden />
                {t("Sobre diario")}
              </p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                {t("Tu carta sorpresa de hoy")}
              </h3>
            </div>
            <span className="chip border-sky-300/25 text-sky-100">
              {t("1 al día")}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2" data-testid="pack-odds">
            {(pack?.odds ?? []).map((odd) => (
              <div
                key={odd.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-100">
                    {tierLabel(odd.id)}
                  </p>
                  <p className="truncate text-[10px] text-slate-400">
                    {t(FRAME_META[odd.frame].label)}
                  </p>
                </div>
                <p className="flex flex-shrink-0 items-center gap-1 text-xs font-bold tabular-nums text-amber-200">
                  <span className="sr-only">
                    {t("{percent} % de probabilidad", { percent: odd.percent })}
                  </span>
                  <span aria-hidden>{odd.percent} %</span>
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {t("Probabilidades públicas: 55 % común, 25 % rara, 15 % épica y 5 % legendaria. El sobre se renueva cada día a medianoche UTC.")}
          </p>

          <div className="mt-5">
            {showcase ? (
              <div className="flex flex-col items-center gap-3">
                {showcaseTier ? (
                  <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-200" data-testid="pack-rarity">
                    {tierLabel(showcaseTier.id)}
                    <span className="text-amber-300" aria-hidden>
                      {"★".repeat(showcaseTier.stars)}
                    </span>
                  </p>
                ) : null}
                <div className="relative w-full max-w-[220px]">
                  {openedNow ? (
                    <div className="pointer-events-none absolute inset-0" aria-hidden>
                      {Array.from({ length: 12 }).map((_, index) => (
                        <span
                          key={index}
                          className="pack-spark"
                          style={
                            {
                              "--a": `${index * 30}deg`,
                              "--d": `${(index % 4) * 0.06}s`,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </div>
                  ) : null}
                  <div
                    className={cn("relative w-full", openedNow && "pack-reveal")}
                    data-testid="pack-reveal"
                    data-frame={showcase.frame}
                  >
                    <button
                      type="button"
                      onClick={() => showcase && onOpen(showcase)}
                      className="block w-full cursor-pointer text-left"
                      aria-label={t("Abrir la carta {name}", { name: showcase.name })}
                      data-testid="pack-card"
                    >
                      <TcgCard creation={showcase} decorative />
                    </button>
                  </div>
                </div>
                <p className="text-center text-xs text-slate-400">
                  {openedNow
                    ? t("¡Enhorabuena! Ya está en tu colección: {name}.", { name: showcase.name })
                    : t("Esta es tu carta de hoy: {name}. Vuelve mañana para otro sobre.", {
                        name: showcase.name,
                      })}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => showcase && onOpen(showcase)}
                    className="btn-ghost px-3.5"
                  >
                    <Sparkles size={15} aria-hidden />
                    {t("Ver carta")}
                  </button>
                </div>
              </div>
            ) : opening ? (
              <div className="flex flex-col items-center gap-3" data-testid="pack-opening">
                <div className="w-full max-w-[190px]" aria-hidden>
                  <div className="pack-box relative aspect-[63/88] w-full">
                    <div className="absolute inset-0 rounded-[7%] bg-gradient-to-br from-amber-300 via-rose-400 to-violet-500 p-[5%] shadow-2xl shadow-fuchsia-900/50">
                      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[5%] bg-[radial-gradient(120%_80%_at_20%_10%,#2a2458_0%,#141033_45%,#070b1a_100%)]">
                        <div className="absolute inset-x-[8%] top-[4%] h-[2px] rounded-full bg-white/25" />
                        <div className="absolute inset-x-[8%] bottom-[4%] h-[2px] rounded-full bg-white/25" />
                        <div className="flex aspect-square w-[30%] rotate-45 items-center justify-center rounded-[22%] bg-gradient-to-br from-amber-200 via-rose-400 to-violet-400 shadow-lg">
                          <Sparkles className="-rotate-45 text-white" size={26} />
                        </div>
                        <p className="mt-[9%] font-display text-lg font-extrabold tracking-tight text-white">
                          Poké<span className="text-rose-300">Forge</span>
                        </p>
                        <p className="mt-0.5 text-[9px] uppercase tracking-[0.2em] text-amber-200/80">
                          {t("Sobre diario")}
                        </p>
                        <div className="animate-shimmer absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.22)_48%,transparent_66%)]" />
                      </div>
                    </div>
                  </div>
                </div>
                <p
                  className="max-w-xs text-center text-xs leading-relaxed text-slate-300"
                  role="status"
                  aria-live="polite"
                >
                  {t("Abriendo el sobre: la suerte está eligiendo tu rareza…")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-4 py-8 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sky-200">
                  <PackageOpen size={20} aria-hidden />
                </span>
                <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
                  {t("Pulsa el botón para descubrir la criatura que te ha tocado hoy.")}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="open-pack"
            onClick={handleOpen}
            disabled={phase !== "idle" || loading || !pack || pack.openedToday}
            className={cn(
              "mt-4 w-full py-3",
              pack?.openedToday ? "btn-ghost cursor-not-allowed opacity-60" : "btn-primary",
            )}
          >
            {opening || loading ? (
              <Loader2 size={17} className="animate-spin" aria-hidden />
            ) : (
              <Gift size={17} aria-hidden />
            )}
            {opening
              ? t("Abriendo sobre…")
              : pack?.openedToday
                ? t("Sobre abierto hoy · vuelve mañana")
                : t("Abrir sobre diario")}
          </button>
          {loadError ? (
            <p role="alert" className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
              {loadError}
            </p>
          ) : null}
        </div>

        <div className="glass rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">
                <Target size={13} aria-hidden />
                {t("Misiones de colección")}
              </p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                {t("Retos de forjador")}
              </h3>
            </div>
            <span className="chip" data-testid="missions-summary">
              {t("{done}/{total} completadas", { done: completed, total: missions.length || 6 })}
            </span>
          </div>

          <ul className="mt-4 space-y-3" data-testid="missions-list">
            {MISSION_DEFS.map((definition) => {
              const status = missions.find((mission) => mission.id === definition.id);
              const progress = status?.progress ?? 0;
              const done = status?.done ?? false;
              const title = locale === "en" ? definition.titleEn : definition.title;
              const description = locale === "en" ? definition.descriptionEn : definition.description;
              return (
                <li
                  key={definition.id}
                  data-testid={`mission-${definition.id}`}
                  className={cn(
                    "rounded-2xl border px-3.5 py-3 transition",
                    done
                      ? "border-emerald-400/25 bg-emerald-400/[0.06]"
                      : "border-white/[0.07] bg-white/[0.02]",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                        {done ? (
                          <CheckCircle2 size={15} className="text-emerald-300" aria-hidden />
                        ) : (
                          <Star size={14} className="text-slate-500" aria-hidden />
                        )}
                        {title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                        {description}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "flex-shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                        done ? "bg-emerald-400/15 text-emerald-200" : "bg-black/25 text-slate-300",
                      )}
                    >
                      {progress}/{definition.goal}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
                    role="progressbar"
                    aria-label={title}
                    aria-valuemin={0}
                    aria-valuemax={definition.goal}
                    aria-valuenow={progress}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        done ? "bg-emerald-400" : "bg-gradient-to-r from-sky-400 to-fuchsia-400",
                      )}
                      style={{ width: `${Math.round((progress / definition.goal) * 100)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            {t("Tu progreso se guarda en tu cuenta de GitHub; como invitado, en la cookie de este navegador.")}
          </p>
        </div>
      </div>
    </section>
  );
}
