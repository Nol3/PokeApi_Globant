"use client";

import { SessionProvider } from "next-auth/react";
import { ToastProvider } from "@/components/pokeforge/ToastProvider";
import { I18nProvider } from "@/components/pokeforge/I18nProvider";
import { ServiceWorkerRegister } from "@/components/pokeforge/ServiceWorkerRegister";
import type { Locale } from "@/lib/i18n/dictionary";

export function Providers({ children, locale }: { children: React.ReactNode; locale: Locale }) {
  return (
    <I18nProvider initialLocale={locale}>
      <SessionProvider refetchOnWindowFocus={false}>
        <ToastProvider>{children}</ToastProvider>
      </SessionProvider>
      <ServiceWorkerRegister />
    </I18nProvider>
  );
}
