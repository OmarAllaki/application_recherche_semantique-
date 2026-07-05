import documentImg from "../assets/document.webp";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen flex bg-slate-50">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img
          src={documentImg}
          alt="Documents"
          className="absolute inset-0 h-full w-full object-cover animate-slow-zoom"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/90 via-violet-900/80 to-purple-900/70" />

        <div className="relative z-10 flex flex-col justify-center p-12 text-white w-full">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Semantic Search AI
            </span>
          </div>

          <div className="space-y-6 animate-fade-in-up mt-12">
            <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
              Explorez vos documents avec l&apos;intelligence artificielle
            </h1>
          </div>
        </div>

        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl animate-pulse-glow" />
        <div className="pointer-events-none absolute bottom-10 left-10 h-56 w-56 rounded-full bg-indigo-400/20 blur-3xl animate-pulse-glow" />
      </div>

      <div className="flex w-full lg:w-1/2 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-8 lg:hidden text-center">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          </div>
          <div className="glass-card p-8 shadow-xl">
            <div className="mb-8 hidden lg:block">
              <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
              {subtitle && (
                <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
              )}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
