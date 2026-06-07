import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'] });

export const metadata = {
  title: 'Pengaduan Masyarakat',
  description: 'Sistem Pengaduan Masyarakat',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={geist.className}>{children}</body>
    </html>
  );
}