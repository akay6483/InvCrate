"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
// Removed ChevronRight to fix lint error
import { LayoutDashboard, Package, Clock, MessageSquare } from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const navItems = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Inventory", href: "/admin/inventory", icon: Package },
    { name: "Reservations", href: "/admin/reservations", icon: Clock },
    { name: "Enquiry Inbox", href: "/admin/enquiries", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50">
      <nav className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-bold text-emerald-700">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white">IC</div>
              InvCrate Admin
            </Link>
            <div className="hidden md:flex gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive 
                        ? "bg-emerald-50 text-emerald-700" 
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
      <main className="py-8 px-4">{children}</main>
    </div>
  );
}