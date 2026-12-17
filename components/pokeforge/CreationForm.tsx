"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Dices, ImagePlus, Loader2, Wand2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateRequestSchema, type GenerateRequest } from "@/lib/validation";
import {
  CARD_FRAMES,
  CREATURE_STYLES,
  FRAME_META,
  POKEMON_TYPES,
  STYLE_META,
  TYPE_THEMES,
  type CardFrame,
  type CreatureStyle,
  type PokemonType,
} from "@/lib/shared/pokemon";
import { pickRandomInspiration } from "@/lib/inspirations";
import { prepareReferenceImage } from "@/lib/image-reference";
import { useI18n } from "./I18nProvider";
import { TypeIcon } from "./icons";

type FieldErrors = Partial<
  Record<"name" | "description" | "type" | "style" | "frame" | "reference" | "form", string>
>;

const FRAME_SWATCH: Record<CardFrame, string> = {
  "classic-holo": "linear-gradient(150deg,#fde68a,#fb7185 45%,#7c3aed)",
  "illustration-rare": "linear-gradient(135deg,#b8c4ff,#ffb7ec 22%,#9ef4ff 45%,#ffe9a8 68%,#c8b6ff)",
  "special-art": "linear-gradient(160deg,#0b1120,#1e293b 55%,#0ea5e9)",
  "gold-secret": "linear-gradient(135deg,#f8e7a5,#b98a2b 28%,#fdf3c4 52%,#9c6f1d 78%,#f4dc8a)",
};

const DEFAULT_VALUES: GenerateRequest = {
  name: "",
  description: "",
  type: "fire",
  style: "cute",
  frame: "illustration-rare",
};

export interface CreationFormPrefill {
  values: GenerateRequest;
  token: number;
}

interface CreationFormProps {
  onSubmit: (values: GenerateRequest) => void | Promise<void>;
  isLoading: boolean;
  initialValues?: GenerateRequest;
  onDraftChange?: (draft: { type: PokemonType; frame: CardFrame }) => void;
}

export function CreationForm({
  onSubmit,
  isLoading,
  initialValues,
  onDraftChange,
}: CreationFormProps) {
  const { locale, t } = useI18n();
  const [values, setValues] = useState<GenerateRequest>(initialValues ?? DEFAULT_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [referencePreview, setReferencePreview] = useState<{
    dataUrl: string;
    palette: string[];
    typeHint: PokemonType;
    fileName: string;
  } | null>(
    initialValues?.reference
      ? {
          dataUrl: initialValues.reference.dataUrl,
          palette: initialValues.reference.palette ?? [],
          typeHint: initialValues.reference.typeHint ?? initialValues.type,
          fileName: t("Foto de referencia"),
        }
      : null,
  );
  const [referenceBusy, setReferenceBusy] = useState(false);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [typeTouched, setTypeTouched] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onDraftChange?.({ type: values.type, frame: values.frame });
  }, [values.type, values.frame, onDraftChange]);

  const randomize = () => {
    setValues(pickRandomInspiration(values.name, locale));
    setReferencePreview(null);
    setReferenceError(null);
    setTypeTouched(false);
    setErrors({});
  };

  const handleReferenceChange = async (file: File | null | undefined) => {
    if (!file) return;
    setReferenceBusy(true);
    setReferenceError(null);
    try {
      const prepared = await prepareReferenceImage(file);
      setValues((prev) => ({
        ...prev,
        type: typeTouched ? prev.type : prepared.typeHint,
        reference: {
          dataUrl: prepared.dataUrl,
          palette: prepared.palette,
          typeHint: prepared.typeHint,
        },
      }));
      setReferencePreview({
        dataUrl: prepared.dataUrl,
        palette: prepared.palette,
        typeHint: prepared.typeHint,
        fileName: file.name || t("Foto de referencia"),
      });
      setErrors((prev) => ({ ...prev, reference: undefined, description: undefined }));
    } catch (error) {
      setReferenceError(
        error instanceof Error ? t(error.message) : t("No se pudo procesar la foto. Prueba con otra."),
      );
    } finally {
      setReferenceBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeReference = () => {
    setValues((prev) => ({ ...prev, reference: undefined }));
    setReferencePreview(null);
    setReferenceError(null);
    setErrors((prev) => ({ ...prev, reference: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;
    const parsed = generateRequestSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && !(key in nextErrors)) {
          nextErrors[key as keyof FieldErrors] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    void Promise.resolve(onSubmit(parsed.data)).catch(() => undefined);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Descripción */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="creature-description" className="text-sm font-semibold text-slate-100">
            {t("Descripción de tu criatura")}
            {referencePreview ? (
              <span className="ml-1.5 text-[11px] font-normal text-slate-400">{t("(opcional con foto)")}</span>
            ) : null}
          </label>
          <button
            type="button"
            onClick={randomize}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-fuchsia-200 transition hover:border-fuchsia-300/40 hover:bg-fuchsia-400/10 disabled:opacity-50"
          >
            <Dices size={13} aria-hidden />
            {t("Sorpréndeme")}
          </button>
        </div>
        <textarea
          id="creature-description"
          name="description"
          rows={4}
          value={values.description}
          onChange={(event) => {
            setValues((prev) => ({ ...prev, description: event.target.value }));
            if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
          }}
          maxLength={400}
          placeholder={
            referencePreview
              ? t("Opcional: añade rasgos que quieras conservar (pelaje, alas, carácter…)")
              : t("Ej.: un zorro de ascuas con cola de llama que salta entre rocas volcánicas…")
          }
          className={cn("field resize-none leading-relaxed", errors.description && "field-error")}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? "description-error" : "description-hint"}
        />
        <div className="mt-1.5 flex items-start justify-between gap-3 text-[11px]">
          <span id="description-hint" className="text-slate-400">
            {referencePreview
              ? t("Con foto basta una idea breve; si la dejas vacía, la criatura se inspira en su paleta.")
              : t("Cuanto más visual sea la idea, mejor sale la ilustración.")}
          </span>
          <span
            className={cn(
              "flex-shrink-0 tabular-nums",
              values.description.length > 360 ? "text-amber-300" : "text-slate-400",
            )}
          >
            {values.description.length}/400
          </span>
        </div>
        {errors.description ? (
          <p id="description-error" className="mt-1.5 text-xs text-rose-300" role="alert">
            {t(errors.description)}
          </p>
        ) : null}
      </div>

      {/* Foto de referencia */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-100">
            {t("Foto de referencia")} <span className="text-[11px] font-normal text-slate-400">{t("(opcional)")}</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-slate-500">{t("se procesa en tu navegador")}</span>
        </div>
        <input
          ref={fileInputRef}
          id="creature-reference"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => void handleReferenceChange(event.target.files?.[0])}
          disabled={isLoading || referenceBusy}
          aria-describedby="reference-hint"
        />
        {referencePreview ? (
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
            <img
              src={referencePreview.dataUrl}
              alt={t("Vista previa de la foto de referencia")}
              className="h-16 w-16 flex-shrink-0 rounded-lg object-cover ring-1 ring-white/15"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-100">{referencePreview.fileName}</p>
              <div className="mt-1.5 flex items-center gap-1" aria-hidden>
                {referencePreview.palette.slice(0, 5).map((color) => (
                  <span
                    key={color}
                    className="h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                    style={{ background: color }}
                  />
                ))}
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-slate-400">
                {t("Tipo sugerido:")}{" "}
                <span className="font-semibold text-slate-200">
                  {t(TYPE_THEMES[referencePreview.typeHint].label)}
                </span>
                {typeTouched && values.type !== referencePreview.typeHint
                  ? ` · ${t("mantienes el tipo que elegiste")}`
                  : ""}
              </p>
            </div>
            <div className="flex flex-shrink-0 flex-col gap-1.5">
              <label
                htmlFor="creature-reference"
                className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-center text-[10.5px] font-medium text-slate-200 transition hover:bg-white/10"
              >
                {t("Cambiar")}
              </label>
              <button
                type="button"
                onClick={removeReference}
                aria-label={t("Quitar foto de referencia")}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10.5px] text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-100"
              >
                <X size={11} aria-hidden /> {t("Quitar")}
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="creature-reference"
            className={cn(
              "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-3 text-center text-xs font-medium text-slate-300 transition hover:border-fuchsia-300/40 hover:bg-fuchsia-400/[0.06] hover:text-white",
              (isLoading || referenceBusy) && "pointer-events-none opacity-60",
            )}
          >
            {referenceBusy ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <ImagePlus size={16} aria-hidden />
            )}
            {referenceBusy ? t("Procesando foto…") : t("Subir una foto: mascota, persona, dibujo…")}
          </label>
        )}
        <p id="reference-hint" className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          {t("La foto se reduce en tu navegador y no se guarda. Con Nano Banana se envía como referencia visual; con FLUX.2 o el modo demo solo inspira la paleta de color.")}
        </p>
        {referenceError || errors.reference ? (
          <p className="mt-1 text-xs text-rose-300" role="alert">
            {t(referenceError ?? errors.reference ?? "")}
          </p>
        ) : null}
      </div>

      {/* Nombre */}
      <div>
        <label htmlFor="creature-name" className="mb-2 block text-sm font-semibold text-slate-100">
          {t("Nombre")}
        </label>
        <input
          id="creature-name"
          name="name"
          type="text"
          value={values.name}
          onChange={(event) => {
            setValues((prev) => ({ ...prev, name: event.target.value }));
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          maxLength={32}
          autoComplete="off"
          placeholder={t("Ej.: Pyrofel")}
          className={cn("field", errors.name && "field-error")}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        {errors.name ? (
          <p id="name-error" className="mt-1.5 text-xs text-rose-300" role="alert">
            {t(errors.name)}
          </p>
        ) : null}
      </div>

      {/* Tipo */}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-100">{t("Tipo elemental")}</legend>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {POKEMON_TYPES.map((type) => {
            const theme = TYPE_THEMES[type];
            const selected = values.type === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setTypeTouched(true);
                  setValues((prev) => ({ ...prev, type: type as PokemonType }));
                  if (errors.type) setErrors((prev) => ({ ...prev, type: undefined }));
                }}
                className={cn(
                  "flex min-w-0 flex-col items-center gap-1 rounded-xl border px-0.5 py-2 text-[10.5px] font-semibold leading-none transition-all",
                  selected
                    ? "border-transparent bg-white/[0.08] text-white"
                    : "border-white/[0.05] bg-white/[0.025] text-slate-400 hover:border-white/15 hover:bg-white/[0.05] hover:text-slate-200",
                )}
                style={
                  selected
                    ? ({
                        boxShadow: `0 0 0 1.5px ${theme.base}, 0 10px 22px -12px ${theme.base}`,
                        backgroundColor: `color-mix(in srgb, ${theme.base} 16%, #0b1120)`,
                      } as CSSProperties)
                    : undefined
                }
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                  style={{
                    background: `color-mix(in srgb, ${theme.base} 24%, transparent)`,
                    color: theme.light,
                  }}
                >
                  <TypeIcon type={type} width={14} height={14} />
                </span>
                <span className="w-full truncate text-center">{t(theme.label)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Estilo */}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-100">{t("Personalidad y estilo")}</legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {CREATURE_STYLES.map((style) => {
            const meta = STYLE_META[style];
            const selected = values.style === style;
            return (
              <button
                key={style}
                type="button"
                aria-pressed={selected}
                onClick={() => setValues((prev) => ({ ...prev, style: style as CreatureStyle }))}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left transition-all",
                  selected
                    ? "border-fuchsia-300/50 bg-fuchsia-400/[0.12] text-white shadow-[0_8px_24px_-14px_rgba(232,121,249,0.9)]"
                    : "border-white/[0.06] bg-white/[0.025] text-slate-300 hover:border-white/15 hover:bg-white/[0.05]",
                )}
              >
                <span className="block text-xs font-semibold leading-tight">{t(meta.label)}</span>
                <span className="mt-0.5 hidden text-[10px] leading-tight text-slate-400 min-[420px]:block">
                  {t(meta.tagline)}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Acabado */}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-100">{t("Acabado de la carta")}</legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {CARD_FRAMES.map((frame) => {
            const meta = FRAME_META[frame];
            const selected = values.frame === frame;
            return (
              <button
                key={frame}
                type="button"
                aria-pressed={selected}
                onClick={() => setValues((prev) => ({ ...prev, frame: frame as CardFrame }))}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all",
                  selected
                    ? "border-amber-300/50 bg-amber-300/[0.08] text-white shadow-[0_8px_24px_-14px_rgba(252,211,77,0.8)]"
                    : "border-white/[0.06] bg-white/[0.025] text-slate-300 hover:border-white/15 hover:bg-white/[0.05]",
                )}
              >
                <span
                  className="h-9 w-6 flex-shrink-0 rounded-md shadow-inner shadow-black/40 ring-1 ring-white/25"
                  style={{ background: FRAME_SWATCH[frame] }}
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-xs font-semibold leading-tight">
                    {t(meta.label)}
                    <span className="text-[9px] text-amber-300" aria-hidden>
                      {"★".repeat(meta.stars)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-slate-400">
                    {t(meta.tagline)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {errors.frame ? (
          <p className="mt-1.5 text-xs text-rose-300" role="alert">
            {t(errors.frame)}
          </p>
        ) : null}
      </fieldset>

      {/* Enviar */}
      <div className="space-y-2 pt-1">
        <button
          type="submit"
          data-testid="forjar-button"
          disabled={isLoading}
          className="btn-primary w-full py-3.5 text-[15px]"
        >
          {isLoading ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden />
              {t("Forjando criatura…")}
            </>
          ) : (
            <>
              <Wand2 size={18} aria-hidden />
              {t("Forjar criatura")}
            </>
          )}
        </button>
        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          {t("Ilustración, stats y carta en segundos. El prompt viaja solo al servidor; tu foto, solo si el proveedor puede usarla como referencia.")}
        </p>
      </div>
    </form>
  );
}
