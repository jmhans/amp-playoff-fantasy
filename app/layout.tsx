import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Auth0Provider } from '@auth0/nextjs-auth0/client';
import Header from './ui/header';
import { ActfanHeader } from '@actfan/shared/header';
import { auth0 } from './lib/auth0';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AMP Playoff Fantasy",
  description: "AMP Playoff Fantasy Football Challenge",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth0.getSession();
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ActfanHeader game="playoffs" user={session?.user} />
        <Auth0Provider>
          <div className="min-h-screen bg-white dark:bg-gray-900">
            <div className="p-6">
              <Header />
              {children}
            </div>
          </div>
        </Auth0Provider>
      </body>
    </html>
  );
}
