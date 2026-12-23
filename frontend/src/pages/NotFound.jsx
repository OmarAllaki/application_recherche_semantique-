import { Link } from "react-router-dom";
import { Compass, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center mesh-bg px-6 text-center">
      <div className="glass-card max-w-md p-10">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          404
        </h1>
        <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
          Page introuvable
        </p>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          La page que vous cherchez n&apos;existe pas ou a été déplacée.
        </p>
        <Link
          to="/"
          className="btn-primary mt-8 inline-flex items-center gap-2 px-6 py-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au dashboard
        </Link>
      </div>
    </div>
  );
}
