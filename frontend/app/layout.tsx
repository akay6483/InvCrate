import type { Metadata } from "next";
import { GeistSans } from 'geist/font/sans';
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Providers from "@/components/Provider";
import { Figtree } from "next/font/google";
import { cn } from "@/lib/utils";

const figtree = Figtree({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "InvCrate | Electronics",
  description: "Secure electronics inventory and reservations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(GeistSans.className, "font-sans", figtree.variable)}>
      <body className="min-h-screen bg-background text-foreground font-sans flex flex-col">
        <Providers>
          <Navbar />
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-grow w-full">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
