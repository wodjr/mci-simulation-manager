interface StatusTagProps {
  label: string;
  status: 'GOOD' | 'BAD' | 'CRITICAL';
}

const statusTone: Record<StatusTagProps['status'], string> = {
  GOOD: 'bg-emerald-100 text-emerald-800',
  BAD: 'bg-amber-100 text-amber-800',
  CRITICAL: 'bg-rose-100 text-rose-800',
};

export function StatusTag({ label, status }: StatusTagProps) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${statusTone[status]}`}>{label}</span>;
}
