"use client";

import { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import {
  Dices,
  Download,
  Heart,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Printer,
  RefreshCw,
  Share2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { copyShareLink, downloadBlob, downloadIllustration, slugify } from "@/lib/download";
import { getEditToken } from "@/lib/edit-tokens";
import type { CreationView } from "@/lib/shared/types";
import { useI18n } from "./I18nProvider";
import { useToast } from "./ToastProvider";

interface CreationActionsProps {
  creation: CreationView;
  onUpdate: (patch: Partial<CreationView>) => void;
  onMutated?: () => void;
  onEdit?: (creation: CreationView) => void;
  className?: string;
}

export function CreationActions({
  creation,
  onUpdate,
  onMutated,
  onEdit,
  className,
}: CreationActionsProps) {
  const auth = useSession();
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const [likePending, setLikePending] = useState(false);
  const [cardPending, setCardPending] = useState(false);
  const [imagePending, setImagePending] = useState(false);
  const [sharePending, setSharePending] = useState(false);
  const [printPending, setPrintPending] = useState(false);
  const [variationPending, setVariationPending] = useState<"art" | "sheet" | null>(null);
  const [editToken, setEditToken] = useState<string | null>(null);

  useEffect(() => {
    // Los tokens de invitado viven en localStorage: solo existen en el cliente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditToken(getEditToken(creation.id));
  }, [creation.id]);

  const viewerId = (auth.data?.user as { id?: string } | undefined)?.id;
  const isOwner = Boolean(viewerId && creation.ownerId && viewerId === creation.ownerId);
  const canManage = !creation.isExample && (Boolean(editToken) || isOwner);

  const handleLike = async () => {
    if (!auth.data) {
      toast({
        title: t("Guarda tus criaturas favoritas"),
        description: t("Inicia sesión con GitHub para que vivan en tu colección."),
        variant: "info",
        action: {
          label: t("Entrar con GitHub"),
          onClick: () =>
            signIn("github", {
              callbackUrl: typeof window !== "undefined" ? window.location.href : "/",
            }),
        },
      });
      return;
    }
    if (likePending) return;
    setLikePending(true);
    try {
      const response = await fetch(`/api/creations/${creation.id}/like`, {
        method: creation.liked ? "DELETE" : "POST",
      });
      const payload = (await response.json().catch(() => ({}))) as {
        liked?: boolean;
        likes?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(t(payload.error || "No se pudo actualizar tu colección."));
      }
      onUpdate({ liked: Boolean(payload.liked), likes: Number(payload.likes ?? creation.likes) });
      onMutated?.();
    } catch (error) {
      toast({
        title: t("No se pudo guardar"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setLikePending(false);
    }
  };

  const handleDownloadCard = async () => {
    if (cardPending) return;
    setCardPending(true);
    try {
      const { renderCreationCardPng } = await import("@/lib/card-render");
      const blob = await renderCreationCardPng(creation, { scale: 2.5, locale });
      downloadBlob(blob, `${slugify(creation.name) || "criatura"}-carta-tcg.png`);
      toast({
        title: t("Carta descargada"),
        description: t("PNG a 1575 × 2200 px, listo para imprimir o compartir."),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo exportar la carta"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setCardPending(false);
    }
  };

  const handleDownloadPrint = async () => {
    if (printPending) return;
    setPrintPending(true);
    try {
      const { buildPrintPackage } = await import("@/lib/print-export");
      const pkg = await buildPrintPackage(creation, locale);
      downloadBlob(pkg.blob, pkg.fileName);
      toast({
        title: t("Paquete de impresión descargado"),
        description: pkg.specs,
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo preparar la impresión"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setPrintPending(false);
    }
  };

  const handleDownloadImage = async () => {
    if (imagePending) return;
    setImagePending(true);
    try {
      await downloadIllustration(creation);
      toast({
        title: t("Ilustración descargada"),
        description: t("Se ha guardado la imagen original en tu dispositivo."),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo descargar la ilustración"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setImagePending(false);
    }
  };

  const handleShare = async () => {
    if (sharePending) return;
    setSharePending(true);
    try {
      const url = await copyShareLink(creation);
      toast({
        title: t("Enlace copiado"),
        description: url,
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo copiar el enlace"),
        description: error instanceof Error ? error.message : t("Copia la URL manualmente."),
        variant: "error",
      });
    } finally {
      setSharePending(false);
    }
  };

  const handleVariation = async (kind: "art" | "sheet") => {
    if (variationPending) return;
    setVariationPending(kind);
    try {
      const token = editToken ?? getEditToken(creation.id);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["x-edit-token"] = token;
      const response = await fetch(`/api/creations/${creation.id}/variation`, {
        method: "POST",
        headers,
        body: JSON.stringify({ kind }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        creation?: CreationView;
        error?: string;
      };
      if (!response.ok || !payload.creation) {
        throw new Error(t(payload.error || "No se pudo generar la variación."));
      }
      onUpdate(payload.creation);
      onMutated?.();
      toast({
        title: kind === "art" ? t("Nueva ilustración lista") : t("Nueva tirada lista"),
        description:
          kind === "art"
            ? t("Misma ficha y personaje, otra interpretación visual.")
            : t("PS, habilidad y ataques recalculados para la misma criatura."),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo generar la variación"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setVariationPending(null);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {!creation.isExample ? (
          <button
            type="button"
            data-testid="like-button"
            onClick={handleLike}
            disabled={likePending}
            aria-pressed={creation.liked}
            aria-label={
              creation.liked
                ? t("Quitar {name} de favoritos ({likes} me gusta)", {
                    name: creation.name,
                    likes: creation.likes,
                  })
                : t("Añadir {name} a favoritos ({likes} me gusta)", {
                    name: creation.name,
                    likes: creation.likes,
                  })
            }
            className={cn(
              "btn px-3.5",
              creation.liked
                ? "border border-rose-400/45 bg-rose-500/20 text-rose-50 hover:bg-rose-500/30"
                : "btn-soft",
            )}
          >
            {likePending ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <Heart
                size={16}
                aria-hidden
                fill={creation.liked ? "currentColor" : "none"}
                className={creation.liked ? "text-rose-300" : ""}
              />
            )}
            <span>{creation.liked ? t("Guardada") : t("Me gusta")}</span>
            <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-200">
              {creation.likes}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          data-testid="download-card"
          onClick={handleDownloadCard}
          disabled={cardPending}
          className="btn-primary px-3.5"
        >
          {cardPending ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <Download size={16} aria-hidden />
          )}
          {cardPending ? t("Exportando…") : t("Descargar carta")}
        </button>

        <button
          type="button"
          data-testid="download-print"
          onClick={handleDownloadPrint}
          disabled={printPending}
          className="btn-ghost px-3.5"
          aria-label={t("Descargar paquete de impresión a 300 DPI con sangrado y dorso")}
          title={t("Paquete de impresión: PNG 300 DPI con sangrado, hoja A4, dorso y guía")}
        >
          {printPending ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <Printer size={16} aria-hidden />
          )}
          <span>{printPending ? t("Preparando…") : t("Imprimir")}</span>
        </button>

        <button
          type="button"
          data-testid="download-image"
          onClick={handleDownloadImage}
          disabled={imagePending}
          className="btn-ghost px-3.5"
          aria-label={t("Descargar ilustración original")}
        >
          {imagePending ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <ImageIcon size={16} aria-hidden />
          )}
          <span>{t("Ilustración")}</span>
        </button>

        {!creation.isExample ? (
          <button
            type="button"
            data-testid="share-button"
            onClick={handleShare}
            disabled={sharePending}
            className="btn-ghost px-3.5"
            aria-label={t("Copiar enlace para compartir la carta")}
          >
            {sharePending ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <Share2 size={16} aria-hidden />
            )}
            <span>{t("Compartir")}</span>
          </button>
        ) : null}
      </div>

      {canManage ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {t("Tu carta")}
          </span>
          {onEdit ? (
            <button
              type="button"
              data-testid="edit-button"
              onClick={() => onEdit(creation)}
              className="btn-ghost px-3.5"
              aria-label={t("Editar nombre, PS, habilidad, ataques y flavor")}
            >
              <Pencil size={16} aria-hidden />
              <span>{t("Editar")}</span>
            </button>
          ) : null}
          <button
            type="button"
            data-testid="variation-art"
            onClick={() => handleVariation("art")}
            disabled={variationPending !== null}
            className="btn-ghost px-3.5"
            aria-label={t("Generar otra ilustración para esta carta")}
            title={t("Otra ilustración: misma ficha, nueva interpretación visual")}
          >
            {variationPending === "art" ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw size={16} aria-hidden />
            )}
            <span>{variationPending === "art" ? t("Ilustrando…") : t("Otra ilustración")}</span>
          </button>
          <button
            type="button"
            data-testid="variation-sheet"
            onClick={() => handleVariation("sheet")}
            disabled={variationPending !== null}
            className="btn-ghost px-3.5"
            aria-label={t("Generar otra tirada de PS, habilidad y ataques")}
            title={t("Otra tirada: nuevos PS, habilidad y ataques para la misma criatura")}
          >
            {variationPending === "sheet" ? (
              <Loader2 size={16} className="animate-spin" aria-hidden />
            ) : (
              <Dices size={16} aria-hidden />
            )}
            <span>{variationPending === "sheet" ? t("Tirando…") : t("Otra tirada")}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
