"use client";

import Link from "next/link";
import { useAdminInventory, useStockHistory } from "@/hooks/useInventory";
import { useAdminReservations } from "@/hooks/useAdminReservations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowRight, Package, AlertTriangle, XCircle, Clock, Send } from "lucide-react";

export default function AdminDashboard() {
  const { data: inventory } = useAdminInventory();
  const { data: movements } = useStockHistory();
  const { data: reservations } = useAdminReservations("pending");

  // Metric Computations
  const totalProducts = inventory?.length || 0;
  const lowStock = inventory?.filter(i => i.availability === 'low_stock').length || 0;
  const outOfStock = inventory?.filter(i => i.availability === 'out_of_stock').length || 0;
  const pendingReservations = reservations?.length || 0;

  const stats = [
    { label: "Total Products", val: totalProducts, icon: Package, color: "border-emerald-500", text: "text-emerald-600" },
    { label: "Low Stock Alerts", val: lowStock, icon: AlertTriangle, color: "border-amber-500", text: "text-amber-600" },
    { label: "Out of Stock", val: outOfStock, icon: XCircle, color: "border-red-500", text: "text-red-600" },
    { 
      label: "Pending Reservations", 
      val: pendingReservations, 
      icon: Clock, 
      color: "border-blue-500", 
      text: "text-blue-600",
      href: "/admin/reservations" // Clickable link for Issue 07
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Real-time store metrics and recent activity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const CardContent = (
            <div className={`bg-white p-6 rounded-2xl border-l-4 ${stat.color} shadow-sm h-full`}>
              <div className="flex justify-between items-start">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <Icon className={`w-5 h-5 ${stat.text} opacity-50`} />
              </div>
              <h2 className="text-4xl font-black text-slate-900 mt-2">{stat.val}</h2>
            </div>
          );

          return stat.href ? (
            <Link key={stat.label} href={stat.href} className="transition-transform hover:scale-[1.02] active:scale-[0.98]">
              {CardContent}
            </Link>
          ) : (
            <div key={stat.label}>{CardContent}</div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Movement Ledger */}
        <div className="lg:col-span-2 bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="p-6 border-b flex justify-between items-center bg-slate-50/50">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-600" /> Recent Stock Movements
            </h3>
            <Link href="/admin/inventory" className="text-xs font-bold text-emerald-700 hover:underline flex items-center">
              View All <ArrowRight className="w-3 h-3 ml-1" />
            </Link>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-transparent hover:bg-transparent">
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements?.slice(0, 6).map((move) => (
                <TableRow key={move.id}>
                  <TableCell className="font-medium">{move.product_name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="uppercase text-[10px] font-bold">
                      {move.movement_type.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className={`text-right font-mono font-bold ${move.quantity > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {move.quantity > 0 ? `+${move.quantity}` : move.quantity}
                  </TableCell>
                  <TableCell className="text-right text-slate-400 text-xs">
                    {new Date(move.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Sidebar Notifications */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-blue-600" /> New Enquiries
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-700 font-medium">&quot;Do you have the A54 in black?&quot;</p>
                <p className="text-[10px] text-slate-400 mt-1 uppercase">From: john@example.com</p>
              </div>
              <Button variant="ghost" className="w-full text-blue-600 font-bold text-xs" asChild>
                <Link href="/admin/enquiries">View Enquiry Inbox <ArrowRight className="w-3 h-3 ml-2" /></Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
