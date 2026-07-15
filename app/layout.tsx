import type { Metadata } from 'next';
import NavBar from '@/components/NavBar';
import MigrationBanner from '@/components/MigrationBanner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Paediatric MCI Simulation Manager',
  description: 'Set up paediatric mass casualty simulation scenarios with instructor and casualty planning.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900">
        <NavBar />
        <MigrationBanner />
        {children}
      </body>
    </html>
  );
}
