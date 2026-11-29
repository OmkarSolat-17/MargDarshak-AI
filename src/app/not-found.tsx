import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6">
      <div className="aurora" />
      <div className="pointer-events-none absolute inset-0 grid-bg" />
      <div className="relative z-10 max-w-lg text-center">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-volt-300">404</div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
          That page isn&apos;t on the roadmap.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mist-400">
          Which is fitting, given the whole product is about knowing where you are and what comes
          next. Let&apos;s get you back to something useful.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard" className="btn btn-primary">
            Go to my dashboard
          </Link>
          <Link href="/discover" className="btn btn-ghost">
            Not sure what you want?
          </Link>
        </div>
      </div>
    </main>
  );
}
