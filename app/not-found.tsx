import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="site-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <span className="chip">
        <Compass size={13} aria-hidden />
        Error 404
      </span>
      <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Esta criatura se ha <span className="text-rainbow">escapado</span>
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
        No encontramos la carta que buscas: puede que el enlace esté mal escrito o que la creación
        ya no esté disponible.
      </p>
      <Link href="/" className="btn-primary mt-7">
        Volver al estudio
      </Link>
    </main>
  );
}
