"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Languages, LogOut } from "lucide-react";
import { signIn, signOut, useSession } from "next-auth/react";
import { GithubIcon, LogoMark } from "./icons";
import { useI18n } from "./I18nProvider";

const NAV = [
  { href: "/#estudio", label: "Estudio" },
  { href: "/#coleccion", label: "Colección" },
  { href: "/#sets", label: "Sets" },
  { href: "/#sobre", label: "Sobre diario" },
  { href: "/#explorar", label: "Explorar" },
];

export function SiteHeader() {
  const { data: session, status } = useSession();
  const { locale, setLocale, t } = useI18n();
  const [devLogin, setDevLogin] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let active = true;
    fetch("/api/auth/providers")
      .then((response) => response.json())
      .then((providers: Record<string, unknown>) => {
        if (active && providers && "dev" in providers) setDevLogin(true);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const viewerId = (session?.user as { id?: string } | undefined)?.id;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#060812]/78 backdrop-blur-xl">
      <div className="section-shell relative flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label={t("PokéForge — Inicio")}>
          <LogoMark className="h-9 w-9" />
          <span className="font-display text-[19px] font-extrabold tracking-tight text-white">
            Poké<span className="text-rainbow">Forge</span>
          </span>
        </Link>

        <nav
          className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 lg:flex"
          aria-label={t("Secciones")}
        >
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="lang-toggle"
            onClick={() => setLocale(locale === "es" ? "en" : "es")}
            aria-label={locale === "es" ? "Switch language to English" : "Cambiar idioma a español"}
            title={locale === "es" ? "Switch to English" : "Cambiar a español"}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <Languages size={13} aria-hidden />
            <span>{locale === "es" ? "EN" : "ES"}</span>
          </button>

          {status === "loading" ? (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-white/[0.05]" aria-hidden />
          ) : session ? (
            <div className="flex items-center gap-2">
              <Link
                href={viewerId ? `/u/${viewerId}` : "/"}
                data-testid="profile-link"
                title={t("Ver mi perfil público")}
                aria-label={t("Ver mi perfil público")}
                className="flex items-center gap-2 rounded-full transition hover:opacity-85"
              >
                {session.user?.image ? (
                  <img
                    src={session.user.image}
                    alt=""
                    width={32}
                    height={32}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full border border-white/15"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xs font-bold text-white">
                    {(session.user?.name ?? "P").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate text-xs text-slate-300 sm:block">
                  {session.user?.name ?? t("Creador")}
                </span>
              </Link>
              <button
                type="button"
                data-testid="logout-button"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label={t("Cerrar sesión")}
                title={t("Cerrar sesión")}
                className="rounded-lg border border-white/10 bg-white/[0.04] p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut size={14} aria-hidden />
              </button>
            </div>
          ) : (
            <>
              {devLogin ? (
                <button
                  type="button"
                  data-testid="dev-login-button"
                  onClick={() => signIn("dev", { callbackUrl: "/" })}
                  className="rounded-lg border border-amber-300/25 bg-amber-300/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-100 transition hover:bg-amber-300/20"
                >
                  {t("Demo local")}
                </button>
              ) : null}
              <button
                type="button"
                data-testid="login-button"
                onClick={() =>
                  signIn("github", {
                    callbackUrl:
                      typeof window !== "undefined"
                        ? window.location.pathname + window.location.search
                        : "/",
                  })
                }
                className="btn-soft !px-3 !py-2 text-xs"
              >
                <GithubIcon width={15} height={15} />
                <span>
                  {t("Entrar")}
                  <span className="hidden sm:inline"> {t("con GitHub")}</span>
                </span>
              </button>
            </>
          )}
        </div>
      </div>
      <nav
        className="section-shell flex gap-1 overflow-x-auto pb-2 lg:hidden"
        aria-label={t("Secciones (móvil)")}
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
          >
            {t(item.label)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
