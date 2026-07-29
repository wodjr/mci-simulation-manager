import Link from 'next/link';

const steps = [
  {
    title: 'Enter simulation details',
    description: 'Capture the exercise date, venue, instructor, and app version.'
  },
  {
    title: 'Register participants',
    description: 'Assign up to 8 headsets and set each participant’s role.'
  },
  {
    title: 'Select casualty waves',
    description: 'Review casualty profiles and assign avatars across up to 4 waves.'
  },
  {
    title: 'Review the summary',
    description: 'Check the validated configuration and print a setup sheet.'
  }
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8 space-y-3">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">MCI Simulation Manager</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Configure paediatric mass casualty scenarios
          </h1>
          <p className="max-w-3xl text-slate-600">
            Replace paper setup forms with a guided digital workflow. Capture instructor details, register headset
            participants, and choose casualty avatars for each wave before printing a ready-to-use setup sheet.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.title} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-600 text-sm font-semibold text-white">
                {index + 1}
              </div>
              <h2 className="text-base font-semibold text-slate-900">{step.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/setup"
            prefetch={false}
            className="inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Start a new setup
          </Link>
          <Link
            href="/summary"
            prefetch={false}
            className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            View last summary
          </Link>
          <Link
            href="/history"
            prefetch={false}
            className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Browse setup history
          </Link>
          <Link
            href="/casualties"
            prefetch={false}
            className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Manage casualty profiles
          </Link>
          <a
            href="/sample-data/P_MCI_Process_Chart.xlsx"
            download
            className="inline-flex items-center justify-center gap-2 rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
            </svg>
            Try the sample workbook
          </a>
        </div>
      </div>
    </main>
  );
}
