"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, RotateCcw, Save, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getEditToken } from "@/lib/edit-tokens";
import { firstIssueMessage, updateCreationSchema } from "@/lib/validation";
import type { CreationView, UpdateCreationRequest } from "@/lib/shared/types";
import { useI18n } from "./I18nProvider";
import { useToast } from "./ToastProvider";

interface CardEditorModalProps {
  creation: CreationView;
  onClose: () => void;
  onSaved: (updated: CreationView) => void;
}

function toForm(creation: CreationView): UpdateCreationRequest {
  return {
    name: creation.name,
    description: creation.description,
    hp: creation.creature.hp,
    category: creation.creature.category,
    abilityName: creation.creature.ability.name,
    abilityDescription: creation.creature.ability.description,
    moves: [
      { ...creation.creature.moves[0] },
      { ...creation.creature.moves[1] },
    ],
    flavor: creation.creature.flavor,
  };
}

export function CardEditorModal({ creation, onClose, onSaved }: CardEditorModalProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [form, setForm] = useState<UpdateCreationRequest>(() => toForm(creation));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const updateMove = (index: 0 | 1, patch: Partial<UpdateCreationRequest["moves"][number]>) => {
    setForm((prev) => ({
      ...prev,
      moves: [
        index === 0 ? { ...prev.moves[0], ...patch } : prev.moves[0],
        index === 1 ? { ...prev.moves[1], ...patch } : prev.moves[1],
      ],
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const parsed = updateCreationSchema.safeParse(form);
    if (!parsed.success) {
      setError(t(firstIssueMessage(parsed.error)));
      return;
    }
    setPending(true);
    setError(null);
    try {
      const token = getEditToken(creation.id);
      const response = await fetch(`/api/creations/${creation.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-edit-token": token } : {}),
        },
        body: JSON.stringify(parsed.data),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        creation?: CreationView;
        error?: string;
      };
      if (!response.ok || !payload.creation) {
        throw new Error(t(payload.error || "No se pudo guardar la carta editada."));
      }
      onSaved(payload.creation);
      toast({
        title: t("Carta actualizada"),
        description: t("Los cambios ya se ven en la carta y en las descargas."),
        variant: "success",
      });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : t("Inténtalo de nuevo.");
      setError(message);
      toast({ title: t("No se pudo guardar"), description: message, variant: "error" });
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("Editar carta de {name}", { name: creation.name })}
      data-testid="card-editor"
    >
      <button
        type="button"
        aria-label={t("Cerrar editor")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#03060f]/88 backdrop-blur-md"
      />
      <div className="animate-fade-up glass relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl shadow-black/60 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{t("Editor de carta")}</p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white">
              {t("Ajusta tu criatura")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {t("Cambia nombre, PS, habilidad, ataques y flavor. La ilustración y el tipo se mantienen.")}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("Cerrar")}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
            <div>
              <label htmlFor="editor-name" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("Nombre")}
              </label>
              <input
                id="editor-name"
                className="field"
                value={form.name}
                maxLength={32}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="editor-hp" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("PS")}
              </label>
              <input
                id="editor-hp"
                className="field"
                type="number"
                min={10}
                max={600}
                step={10}
                value={form.hp}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, hp: Number(event.target.value) || 0 }))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="editor-category" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("Categoría")}
              </label>
              <input
                id="editor-category"
                className="field"
                value={form.category}
                maxLength={60}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="editor-ability-name" className="mb-1.5 block text-xs font-semibold text-slate-200">
                {t("Habilidad")}
              </label>
              <input
                id="editor-ability-name"
                className="field"
                value={form.abilityName}
                maxLength={60}
                onChange={(event) => setForm((prev) => ({ ...prev, abilityName: event.target.value }))}
              />
            </div>
          </div>

          <div>
            <label htmlFor="editor-ability-desc" className="mb-1.5 block text-xs font-semibold text-slate-200">
              {t("Descripción de la habilidad")}
            </label>
            <textarea
              id="editor-ability-desc"
              className="field resize-none"
              rows={2}
              maxLength={220}
              value={form.abilityDescription}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, abilityDescription: event.target.value }))
              }
            />
          </div>

          {([0, 1] as const).map((index) => (
            <fieldset key={index} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <legend className="px-1 text-xs font-semibold text-fuchsia-200">
                {t("Ataque {number}", { number: index + 1 })}
              </legend>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_92px_104px]">
                <div>
                  <label
                    htmlFor={`editor-move-${index}-name`}
                    className="mb-1.5 block text-[11px] font-medium text-slate-300"
                  >
                    {t("Nombre")}
                  </label>
                  <input
                    id={`editor-move-${index}-name`}
                    className="field"
                    value={form.moves[index].name}
                    maxLength={50}
                    onChange={(event) => updateMove(index, { name: event.target.value })}
                  />
                </div>
                <div>
                  <label
                    htmlFor={`editor-move-${index}-cost`}
                    className="mb-1.5 block text-[11px] font-medium text-slate-300"
                  >
                    {t("Coste")}
                  </label>
                  <input
                    id={`editor-move-${index}-cost`}
                    className="field"
                    type="number"
                    min={1}
                    max={5}
                    value={form.moves[index].cost}
                    onChange={(event) =>
                      updateMove(index, { cost: Number(event.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <label
                    htmlFor={`editor-move-${index}-damage`}
                    className="mb-1.5 block text-[11px] font-medium text-slate-300"
                  >
                    {t("Daño")}
                  </label>
                  <input
                    id={`editor-move-${index}-damage`}
                    className="field"
                    type="number"
                    min={10}
                    max={500}
                    step={10}
                    value={form.moves[index].damage}
                    onChange={(event) =>
                      updateMove(index, { damage: Number(event.target.value) || 0 })
                    }
                  />
                </div>
              </div>
              <div className="mt-3">
                <label
                  htmlFor={`editor-move-${index}-desc`}
                  className="mb-1.5 block text-[11px] font-medium text-slate-300"
                >
                  {t("Descripción")}
                </label>
                <textarea
                  id={`editor-move-${index}-desc`}
                  className="field resize-none"
                  rows={2}
                  maxLength={220}
                  value={form.moves[index].description}
                  onChange={(event) => updateMove(index, { description: event.target.value })}
                />
              </div>
            </fieldset>
          ))}

          <div>
            <label htmlFor="editor-flavor" className="mb-1.5 block text-xs font-semibold text-slate-200">
              {t("Texto de sabor (flavor)")}
            </label>
            <textarea
              id="editor-flavor"
              className="field resize-none"
              rows={2}
              maxLength={240}
              value={form.flavor}
              onChange={(event) => setForm((prev) => ({ ...prev, flavor: event.target.value }))}
            />
          </div>

          <div>
            <label htmlFor="editor-description" className="mb-1.5 block text-xs font-semibold text-slate-200">
              {t("Descripción de la criatura")}
            </label>
            <textarea
              id="editor-description"
              className="field resize-none"
              rows={2}
              maxLength={400}
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100">
              {t(error)}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setForm(toForm(creation));
                setError(null);
              }}
              disabled={pending}
              className="btn-ghost px-3.5"
            >
              <RotateCcw size={15} aria-hidden />
              {t("Restaurar")}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="btn-ghost px-3.5"
              data-testid="editor-cancel"
            >
              {t("Cancelar")}
            </button>
            <button
              type="submit"
              disabled={pending}
              data-testid="editor-save"
              className={cn("btn-primary px-4")}
            >
              {pending ? (
                <Loader2 size={16} className="animate-spin" aria-hidden />
              ) : (
                <Save size={16} aria-hidden />
              )}
              {pending ? t("Guardando…") : t("Guardar cambios")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
