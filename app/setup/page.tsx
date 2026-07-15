import SimulationSetupForm from '@/components/SimulationSetupForm';

export default function SetupPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8 space-y-3">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Simulation setup</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Enter simulation, participant, and wave details
          </h1>
          <p className="max-w-3xl text-slate-600">
            Fill in every section below. Your progress is saved automatically in this browser, so you can leave and
            come back without losing data.
          </p>
        </div>
        <SimulationSetupForm />
      </div>
    </main>
  );
}
