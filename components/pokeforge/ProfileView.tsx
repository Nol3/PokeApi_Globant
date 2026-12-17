"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, Sparkles, Users } from "lucide-react";
import type { CreationView } from "@/lib/shared/types";
import { CardEditorModal } from "./CardEditorModal";
import { CardModal } from "./CardModal";
import { CreationGrid } from "./CreationGrid";
import { useI18n } from "./I18nProvider";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useToast } from "./ToastProvider";

interface ProfileViewProps {
  ownerId: string;
  name: string;
  creations: CreationView[];
  isOwner: boolean;
}

export function ProfileView({ ownerId, name, creations: initial, isOwner }: ProfileViewProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<CreationView | null>(null);
  const [editing, setEditing] = useState<CreationView | null>(null);

  const updateItem = (patch: Partial<CreationView>) => {
    if (!patch.id) return;
    setItems((current) =>
      current.map((item) => (item.id === patch.id ? { ...item, ...patch } : item)),
    );
    setSelected((current) =>
      current && current.id === patch.id ? { ...current, ...patch } : current,
    );
  };

  const handleEdited = (updated: CreationView) => {
    setEditing(null);
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setSelected((current) =>
      current && current.id === updated.id ? updated : current,
    );
  };

  const handleCopyProfile = async () => {
    const url = `${window.location.origin}/u/${ownerId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: t("Enlace del perfil copiado"), description: url, variant: "success" });
    } catch {
      toast({ title: t("Copia el enlace manualmente"), description: url, variant: "info" });
    }
  };

  const distinctTypes = new Set(items.map((item) => item.type)).size;
  const totalLikes = items.reduce((sum, item) => sum + item.likes, 0);
  const initialLetter = (name.trim().charAt(0) || "P").toUpperCase();

  return (
    <div className="site-bg min-h-screen">
      <SiteHeader />
      <main className="section-shell py-10 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden />
          {t("Volver al estudio")}
        </Link>

        <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <span
              className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-sky-500/30 via-fuchsia-500/20 to-amber-400/20 font-display text-2xl font-extrabold text-white"
              aria-hidden
            >
              {initialLetter}
            </span>
            <div>
              <p className="eyebrow">
                <Users size={13} aria-hidden />
                {t("Perfil de creador")}
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {name}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {items.length === 1
                  ? t("{count} criatura original forjada en PokéForge AI", { count: items.length })
                  : t("{count} criaturas originales forjadas en PokéForge AI", { count: items.length })}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleCopyProfile} className="btn-ghost px-3.5" data-testid="copy-profile">
              <Copy size={15} aria-hidden />
              {t("Copiar enlace")}
            </button>
            <Link href="/#estudio" className="btn-primary px-3.5">
              <Sparkles size={15} aria-hidden />
              {t("Forjar la mía")}
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
          {[
            { label: items.length === 1 ? t("Carta") : t("Cartas"), value: items.length },
            { label: distinctTypes === 1 ? t("Tipo distinto") : t("Tipos distintos"), value: distinctTypes },
            { label: t("Me gusta recibidos"), value: totalLikes },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-2xl px-3 py-3 text-center">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-slate-400">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <CreationGrid items={items} onOpen={setSelected} />
        </div>

        {isOwner ? (
          <p className="mt-6 text-xs text-slate-400">
            {t("Este es tu perfil público: cualquiera con el enlace puede ver tus cartas. Solo tú puedes editarlas.")}
          </p>
        ) : null}

        <div className="glass mt-10 flex flex-col items-start gap-3 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {t("¿Quieres tu propia galería?")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              {t("Forja criaturas, guarda las que más te gusten y comparte tu perfil público.")}
            </p>
          </div>
          <Link href="/#estudio" className="btn-primary">
            {t("Crear mi primera carta")}
          </Link>
        </div>
      </main>
      <SiteFooter />

      {selected ? (
        <CardModal
          creation={selected}
          onClose={() => setSelected(null)}
          onUpdate={updateItem}
          onEdit={isOwner ? setEditing : undefined}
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
