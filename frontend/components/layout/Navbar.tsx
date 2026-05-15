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
    <nav className="w-full border-b border-border bg-card text-card-foreground shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-foreground">
            {settings?.logo_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={settings.logo_url} alt="Logo" className="h-8 w-8 object-contain" />
              </>
            ) : (
              <span className="w-3 h-3 bg-primary"></span>
            )}
            {isLoading ? "Loading..." : settings?.shop_name || "InvCrate"}
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors pb-1 mt-1">
              Catalog
            </Link>
            {role === 'admin' && (
              <Link href="/admin/dashboard" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors pb-1 mt-1">
                Admin Panel
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {!isLoggedIn ? (
            <Link 
              href="/login"
              className="text-sm font-medium text-primary-foreground bg-primary border border-primary px-4 py-1.5 hover:opacity-90 transition-opacity"
            >
              Login / Register
            </Link>
          ) : (
            <>
              <Link href="/account" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                My Account
              </Link>
              <button 
                onClick={handleLogout}
                className="text-sm font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground px-3 py-1.5 transition-colors"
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
