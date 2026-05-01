"use client";

import Link from "next/link";
import { useShopSettings } from "@/hooks/useApi";

export default function Navbar() {
  const { data: settings, isLoading } = useShopSettings();

  return (
    <nav className="w-full border-b border-slate-200 bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-slate-900">
            {settings?.logo_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={settings.logo_url} alt="Logo" className="h-8 w-8 object-contain" />
              </>
            ) : (
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            )}
            {isLoading ? "Loading..." : settings?.shop_name || "InvCrate"}
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium border-b-2 border-emerald-500 text-slate-900 pb-1 mt-1">
              Catalog
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link 
            href="/login"
            className="text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-1.5 rounded-md hover:bg-emerald-100 transition-colors"
          >
            Sign In / Register
          </Link>
        </div>
      </div>
    </nav>
  );
}