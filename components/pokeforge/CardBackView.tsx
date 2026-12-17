"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Link2, Loader2, Sparkles } from "lucide-react";
import { downloadBlob } from "@/lib/download";
import { setPngDpi } from "@/lib/png-dpi";
import { bytesToArrayBuffer } from "@/lib/zip";
import { renderCardBackCanvas, PRINT_SPECS } from "@/lib/print-export";
import { useI18n } from "./I18nProvider";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { useToast } from "./ToastProvider";

const BACK_W = 750;
const BACK_H = 1050;
const DPI = 300;

export function CardBackView() {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const visible = canvasRef.current;
    if (!visible) return;
    let cancelled = false;
    // El dibujo usa la fuente display del documento, ya cargada tras hidratar.
    const draw = () => {
      if (cancelled) return;
      try {
        const rendered = renderCardBackCanvas(BACK_W, BACK_H, locale);
        visible.width = BACK_W;
        visible.height = BACK_H;
        visible.getContext("2d")?.drawImage(rendered, 0, 0);
        setReady(true);
      } catch {
        setReady(false);
      }
    };
    if (document.fonts?.ready) {
      void document.fonts.ready.then(draw);
    } else {
      draw();
    }
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleDownload = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const rendered = renderCardBackCanvas(BACK_W, BACK_H, locale);
      const blob = await new Promise<Blob | null>((resolve) =>
        rendered.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error(t("No se pudo exportar el dorso."));
      const bytes = setPngDpi(new Uint8Array(await blob.arrayBuffer()), DPI);
      downloadBlob(new Blob([bytesToArrayBuffer(bytes)], { type: "image/png" }), "dorso-pokeforge-300dpi.png");
      toast({
        title: t("Dorso descargado"),
        description: t("PNG de {w} × {h} px a {dpi} DPI, listo para imprimir por detrás.", {
          w: BACK_W,
          h: BACK_H,
          dpi: DPI,
        }),
        variant: "success",
      });
    } catch (error) {
      toast({
        title: t("No se pudo descargar el dorso"),
        description: error instanceof Error ? error.message : t("Inténtalo de nuevo."),
        variant: "error",
      });
    } finally {
      setDownloading(false);
    }
  }, [downloading, locale, t, toast]);

  const handleCopy = async () => {
    const url = `${window.location.origin}/dorso`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: t("Enlace del dorso copiado"), description: url, variant: "success" });
    } catch {
      toast({ title: t("Copia el enlace manualmente"), description: url, variant: "info" });
    }
  };

  return (
    <div className="site-bg min-h-screen">
      <SiteHeader />
      <main className="section-shell py-10 sm:py-14">
        <Link
          href="/#estudio"
          className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden />
          {t("Volver al estudio")}
        </Link>

        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[340px]">
            <div className="tcg-scene">
              <canvas
                ref={canvasRef}
                width={BACK_W}
                height={BACK_H}
                role="img"
                aria-label={t("Dorso oficial de carta PokéForge")}
                className="tcg-card block aspect-[63/88] h-auto w-full rounded-[4.5%] shadow-2xl shadow-black/60"
                data-testid="card-back-canvas"
              />
            </div>
          </div>

          <div className="max-w-xl">
            <p className="eyebrow">
              <Sparkles size={13} aria-hidden />
              {t("Dorso oficial")}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t("El dorso de tus cartas, listo para compartir e imprimir")}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
              {t("El mismo dorso que incluye el paquete de impresión de cada carta, ahora en una página pública. Descárgalo en PNG a 300 DPI o comparte este enlace con quien quieras.")}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="download-back"
                onClick={handleDownload}
                disabled={downloading || !ready}
                className="btn-primary px-4"
              >
                {downloading ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                ) : (
                  <Download size={16} aria-hidden />
                )}
                {downloading
                  ? t("Exportando…")
                  : t("Descargar PNG ({w} × {h} · {dpi} DPI)", { w: BACK_W, h: BACK_H, dpi: DPI })}
              </button>
              <button type="button" onClick={handleCopy} className="btn-ghost px-3.5">
                <Link2 size={15} aria-hidden />
                {t("Copiar enlace")}
              </button>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="glass rounded-2xl px-3.5 py-3">
                <dt className="text-slate-400">{t("Resolución")}</dt>
                <dd className="mt-1 font-semibold text-white tabular-nums">{BACK_W} × {BACK_H} px</dd>
              </div>
              <div className="glass rounded-2xl px-3.5 py-3">
                <dt className="text-slate-400">{t("Densidad")}</dt>
                <dd className="mt-1 font-semibold text-white tabular-nums">{DPI} DPI</dd>
              </div>
              <div className="glass rounded-2xl px-3.5 py-3">
                <dt className="text-slate-400">{t("Tamaño impreso")}</dt>
                <dd className="mt-1 font-semibold text-white">63 × 88 mm</dd>
              </div>
            </dl>

            <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
              {t("Consejo: imprime en papel de 250–300 g con acabado satinado y usa el mismo dorso en todas tus cartas. El paquete de impresión de cada carta ya lo incluye junto al sangrado y la hoja A4 con marcas de corte ({trim} px).", { trim: `${PRINT_SPECS.trimPx[0]} × ${PRINT_SPECS.trimPx[1]}` })}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
