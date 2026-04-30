"use client";

import Link from "next/link";
import { useState } from "react";

export default function Navbar() {
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  return (
    <nav className="w-full border-b border-slate-200 bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Logo & Primary Links */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-slate-900">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            InvCrate
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium border-b-2 border-emerald-500 text-slate-900 pb-1 mt-1">
              Catalog
            </Link>
            {/* The hidden admin route you suggested */}
            <Link href="/admin" className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">
              Admin
            </Link>
          </div>
        </div>

        {/* Right Side Controls */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <button 
              onClick={() => setIsAccountOpen(!isAccountOpen)}
              className="text-sm font-medium text-slate-700 border border-slate-200 px-4 py-1.5 rounded-md hover:bg-slate-50 flex items-center gap-2 transition-colors"
            >
              My Account ▾
            </button>
            
            {isAccountOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-50">
                <Link href="/login" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Log in</Link>
                <Link href="/register" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 border-t border-slate-100">Create account</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
