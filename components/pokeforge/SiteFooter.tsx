"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { GithubIcon, LogoMark } from "./icons";
import { useI18n } from "./I18nProvider";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-8 border-t border-white/[0.06] bg-[#050710]/70">
      <div className="section-shell grid gap-8 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label={t("PokéForge — Inicio")}>
            <LogoMark className="h-8 w-8" />
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Poké<span className="text-rainbow">Forge</span>
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-500">
            {t("Creador de criaturas imaginarias y cartas TCG generativas. Proyecto de fans sin afiliación con Nintendo, Creatures Inc., GAME FREAK ni The Pokémon Company; todas las criaturas e ilustraciones son originales.")}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("Proyecto")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a
                href="https://github.com/Nol3/PokeApi_Globant"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <GithubIcon width={14} height={14} />
                {t("Código en GitHub")}
              </a>
            </li>
            <li>
              <a
                href="https://nol3.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <ExternalLink size={14} aria-hidden />
                {t("Portfolio de Nol3")}
              </a>
            </li>
            <li>
              <Link href="/dorso" className="text-slate-300 transition hover:text-white">
                {t("Dorso de carta")}
              </Link>
            </li>
            <li>
              <Link href="/#estudio" className="text-slate-300 transition hover:text-white">
                {t("Volver al estudio")}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("Bajo el capó")}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["Next.js 16", "React 19", "FLUX.2", "Nano Banana", "GitHub OAuth", "PostgreSQL", "Canvas 2D"].map(
              (tech) => (
                <span key={tech} className="chip">
                  {tech}
                </span>
              ),
            )}
          </div>
        </div>
      </div>
      <div className="section-shell flex flex-col gap-1 border-t border-white/[0.05] py-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-1">
          © {new Date().getFullYear()} PokéForge ·{" "}
          {t("Hecho con Next.js, IA generativa y mucho cariño por las cartas.")}
        </span>
        <span>{t("Las ilustraciones de ejemplo son maquetas de muestra; las tuyas se generan bajo demanda.")}</span>
      </div>
    </footer>
  );
}
