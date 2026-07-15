import Link from 'next/link';
import { BrandMark } from '@/components/authoring/BrandMark';

export default function AuthoringHomePage() {
  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <section className="mx-auto max-w-5xl">
        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-sm">
          <div className="px-8 py-12 sm:px-12 sm:py-16">
            <BrandMark className="h-16 w-16" />
            <p className="mt-6 text-sm uppercase tracking-[0.3em] text-slate-400">MCI Clinical Authoring Studio</p>
            <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Paediatric Mass Casualty Incident Simulator
            </h1>
            <p className="mt-4 max-w-2xl text-slate-300">
              Import scenario workbooks, review casualty progression minute by minute, and author new simulation cases.
            </p>
            <div className="mt-8 flex flex-wrap items-start gap-6">
              <div>
                <Link
                  href="/authoring/library"
                  className="inline-flex rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
                >
                  View Library
                </Link>
                <p className="mt-2 max-w-[16rem] text-xs text-slate-400">Browse, search, and open saved casualty scenarios.</p>
              </div>
              <div>
                <Link
                  href="/authoring/new-casualty"
                  className="inline-flex rounded-lg border border-slate-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  + Add New Casualty
                </Link>
                <p className="mt-2 max-w-[16rem] text-xs text-slate-400">Author a new scenario from scratch, minute by minute.</p>
              </div>
              <div>
                <Link
                  href="/"
                  className="inline-flex rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10"
                >
                  ← Simulation Manager
                </Link>
                <p className="mt-2 max-w-[16rem] text-xs text-slate-400">Back to the simulation setup tool.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
