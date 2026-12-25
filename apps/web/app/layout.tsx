import type { Metadata } from 'next';
import { getSiteBaseUrl } from '@/lib/site-url';
import { ThemeToggle } from './theme-toggle';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default: 'Arena Sites',
    template: '%s · Arena Sites',
  },
  description: 'Publish Are.na channels or a user profile as a self-hosted editorial site across four layouts with light and dark themes.',
  applicationName: 'Arena Sites',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('arena-sites-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}" }} /></head>
      <body>{children}<ThemeToggle /></body>
    </html>
  );
}
