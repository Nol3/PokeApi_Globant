"use client";

import { useEffect, useState } from "react";
import { Heart, Lock, RefreshCw, Sparkles } from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import type { CreationView } from "@/lib/shared/types";
import { CreationGrid } from "./CreationGrid";
import { GithubIcon } from "./icons";

interface CollectionSectionProps {
  version: number;
  onOpen: (creation: CreationView) => void;
}

type Tab = "liked" | "mine";

export function CollectionSection({ version, onOpen }: CollectionSectionProps) {
  const { data: session, status } = useSession();
  const [tab, setTab] = useState<Tab>("liked");
  const [items, setItems] = useState<CreationView[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpiar estado al cerrar sesión
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/creations?scope=${tab}&limit=12`, { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as {
          creations?: CreationView[];
          error?: string;
        };
        if (!response.ok) throw new Error(payload.error || "No se pudo cargar tu colección.");
        return payload;
      })
      .then((payload) => {
        if (active) setItems(Array.isArray(payload.creations) ? payload.creations : []);
      })
      .catch((reason: unknown) => {
        if (active) {
          setItems([]);
          setError(reason instanceof Error ? reason.message : "No se pudo cargar tu colección.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session, tab, version, retry]);

  return (
    <section id="coleccion" className="section-shell scroll-mt-24 border-t border-white/[0.06] py-20">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-300" aria-hidden />
            01 — Tu colección
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Tus favoritas, siempre a mano
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
            Pulsa el corazón de cualquier carta para guardarla en tu cuenta. También puedes
            revisitar todas las criaturas que has forjado.
          </p>
        </div>
        {session ? (
          <div
            role="tablist"
            aria-label="Vistas de tu colección"
            className="inline-flex w-fit items-center gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "liked"}
              onClick={() => setTab("liked")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                tab === "liked" ? "bg-white/10 text-white shadow-sm" : "text-slate-400 hover:text-slate-200",
              )}
            >
              <Heart size={14} aria-hidden fill={tab === "liked" ? "currentColor" : "none"} />
              Me gusta
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "mine"}
              onClick={() => setTab("mine")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                tab === "mine" ? "bg-white/10 text-white shadow-sm" : "text-slate-400 hover:text-slate-200",
              )}
            >
              <Sparkles size={14} aria-hidden />
              Mis creaciones
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-8">
        {status === "loading" ? (
          <CreationGrid items={[]} loading onOpen={onOpen} />
        ) : !session ? (
          <div className="glass flex flex-col items-center gap-4 rounded-3xl px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-fuchsia-200">
              <Lock size={20} aria-hidden />
            </span>
            <div className="max-w-md space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">Tu colección vive en tu cuenta</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Entra con GitHub para guardar las criaturas que te gusten y recuperarlas en
                cualquier dispositivo. Como invitado puedes crear y descargar cartas igualmente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => signIn("github", { callbackUrl: "/#coleccion" })}
              className="btn-soft"
            >
              <GithubIcon width={16} height={16} />
              Entrar con GitHub
            </button>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-3xl border border-rose-400/20 bg-rose-500/[0.05] px-6 py-10 text-center"
          >
            <p className="text-sm text-rose-100">{error}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="btn-ghost">
              <RefreshCw size={15} aria-hidden />
              Reintentar
            </button>
          </div>
        ) : (
          <CreationGrid
            items={items}
            loading={loading}
            onOpen={onOpen}
            empty={
              <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center">
                {tab === "liked" ? (
                  <>
                    <Heart size={22} className="text-slate-500" aria-hidden />
                    <p className="text-sm font-semibold text-slate-200">Aún no te gusta ninguna criatura</p>
                    <p className="max-w-sm text-xs leading-relaxed text-slate-500">
                      Cuando pulses <span className="text-rose-300">Me gusta</span> en una carta,
                      aparecerá aquí para siempre.
                    </p>
                  </>
                ) : (
                  <>
                    <Sparkles size={22} className="text-slate-500" aria-hidden />
                    <p className="text-sm font-semibold text-slate-200">Todavía no has forjado ninguna</p>
                    <p className="max-w-sm text-xs leading-relaxed text-slate-500">
                      Escribe una idea, elige su tipo y acabado, y tu primera criatura vivirá aquí.
                    </p>
                    <a href="#estudio" className="btn-primary mt-1">
                      Ir al estudio
                    </a>
                  </>
                )}
              </div>
            }
          />
        )}
      </div>
    </section>
  );
}
