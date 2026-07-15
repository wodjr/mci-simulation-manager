import type { SelectHTMLAttributes } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
}

export function Select({ label, className = '', children, ...props }: SelectProps) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      <span>{label}</span>
      <select className={`mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100 ${className}`} {...props}>
        {children}
      </select>
    </label>
  );
}
