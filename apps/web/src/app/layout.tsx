import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';

// Render on every request: a prerendered copy cached for a year (s-maxage) kept serving an
// old build's HTML on the server after a deploy, pointing at JS files that no longer exist.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'VYHIR CivilERP — Operations Control Center',
  description: 'Enterprise Civil Construction ERP & Linear Telemetry Control Center',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F8FAFC]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
