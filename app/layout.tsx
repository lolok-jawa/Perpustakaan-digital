import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Perpustakaan UIN Suka",
    template: "%s · Perpustakaan UIN Suka",
  },
  description:
    "Aplikasi perpustakaan UIN Sunan Kalijaga. Cari buku dan jurnal, pinjam koleksi, kelola denda.",
};

export const viewport: Viewport = {
  themeColor: "#9e2b25",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${poppins.variable} font-sans`}>{children}</body>
    </html>
  );
}
