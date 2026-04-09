import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import './globals.css';
import Navbar from '@/components/Navbar';
import AIChatBot from '@/components/AIChatBot';

export const metadata: Metadata = {
  title: 'RoomieAI — Smart Roommate Finder',
  description:
    'Find your perfect roommate for PGs, flats, and co-living spaces with AI-powered compatibility matching.',
  keywords: ['roommate finder', 'PG', 'flat share', 'co-living', 'AI matching', 'India'],
  openGraph: {
    title: 'RoomieAI — Smart Roommate Finder',
    description: 'Find your perfect roommate with AI-powered compatibility matching.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <AIChatBot />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { background: '#fff', color: '#111', borderRadius: '10px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </body>
    </html>
  );
}
