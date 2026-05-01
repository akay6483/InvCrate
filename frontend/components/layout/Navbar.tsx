"use client";

import Link from "next/link";
import { useShopSettings } from "@/hooks/useApi";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const { data: settings, isLoading } = useShopSettings();
  const { role, isLoggedIn } = useAuth();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login'; // Force reload to clear client state
  };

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
            <Link href="/" className="text-sm font-medium hover:text-emerald-600 transition-colors text-slate-600 pb-1 mt-1">
              Catalog
            </Link>
            {role === 'admin' && (
              <Link href="/admin/dashboard" className="text-sm font-medium hover:text-emerald-600 transition-colors text-slate-600 pb-1 mt-1">
                Admin Panel
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {!isLoggedIn ? (
            <Link 
              href="/login"
              className="text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-1.5 rounded-md hover:bg-emerald-100 transition-colors"
            >
              Sign In
            </Link>
          ) : (
            <>
              <Link href="/account" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">
                My Account
              </Link>
              <button 
                onClick={handleLogout}
                className="text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-md transition-colors"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}