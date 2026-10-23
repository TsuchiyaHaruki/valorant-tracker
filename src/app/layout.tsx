import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VALORANT Tracker",
  description: "VALORANT の戦績・ランク・エージェント情報を確認できるアプリ",
};

const navLinks = [
  { href: "/", label: "戦績検索" },
  { href: "/agents", label: "エージェント図鑑" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-surface-2 bg-surface">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
            <Link href="/" className="font-mono text-lg font-bold tracking-widest">
              VAL<span className="text-accent">/</span>TRACKER
            </Link>
            <div className="flex gap-4 text-sm">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-muted transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-surface-2 px-4 py-6 text-center text-xs text-muted">
          このアプリは Riot Games と提携していません。データは HenrikDev API および
          valorant-api.com を利用しています。
        </footer>
      </body>
    </html>
  );
}
