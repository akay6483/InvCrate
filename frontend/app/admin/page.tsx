"use client";

import Link from "next/link";
import { useAdminDashboard } from "@/hooks/useDashboardSettings";
import { ArrowRight, Package, AlertTriangle, XCircle, Clock, Send, CheckCircle, Settings } from "lucide-react";

// 1. Define the props for MetricCard to replace 'any'
interface MetricCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
}

// 2. Define the shape of a movement to replace 'any' in the map
interface Movement {
  id: string;
  product_name: string;
  movement_type: string;
  quantity: number;
}

export default function AdminDashboard() {
  const { data: metrics, isLoading } = useAdminDashboard();

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading dashboard...</div>;
  if (!metrics) return <div className="p-8 text-red-500">Failed to load metrics.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1">Real-time metrics from the backend service.</p>
        </div>
        <Link href="/admin/settings" className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-bold hover:bg-slate-200 transition-colors">
          <Settings className="w-4 h-4" /> Shop Settings
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <MetricCard label="Active Products" value={metrics.active_products} icon={Package} color="border-blue-500" />
        <MetricCard label="Low Stock" value={metrics.low_stock_count} icon={AlertTriangle} color="border-amber-500" />
        <MetricCard label="Out of Stock" value={metrics.out_of_stock_count} icon={XCircle} color="border-red-500" />
        <MetricCard label="Unread Enquiries" value={metrics.unread_enquiries} icon={Send} color="border-purple-500" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <Link href="/admin/reservations" className="block transition-transform hover:scale-[1.02]">
           <MetricCard label="Pending Reserv." value={metrics.pending_reservations} icon={Clock} color="border-amber-400" />
        </Link>
        <MetricCard label="Approved Reserv." value={metrics.approved_reservations} icon={CheckCircle} color="border-blue-400" />
        <MetricCard label="Completed Sales" value={metrics.completed_reservations} icon={Package} color="border-emerald-500" />
        <MetricCard label="Rejected" value={metrics.rejected_reservations} icon={XCircle} color="border-slate-400" />
      </div>
      
      {/* Movements Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-slate-50 font-bold flex justify-between">
            Recent Stock Movements
            <Link href="/admin/inventory" className="text-xs text-primary flex items-center">View All <ArrowRight className="w-3 h-3 ml-1" /></Link>
        </div>
        <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-border">
                {metrics.recent_stock_movements.map((move: Movement) => (
                    <tr key={move.id} className="hover:bg-slate-50">
                        <td className="p-4">{move.product_name}</td>
                        <td className="p-4"><span className="uppercase text-[10px] font-bold bg-slate-100 px-2 py-1 rounded">{move.movement_type}</span></td>
                        <td className="p-4 text-right font-mono font-bold">{move.quantity}</td>
                    </tr>
                ))}
            </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color }: MetricCardProps) {
  return (
    <div className={`bg-card p-6 rounded-xl border-l-4 ${color} border border-y-border border-r-border shadow-sm`}>
      <div className="flex justify-between items-start">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
        <Icon className="w-4 h-4 text-muted-foreground opacity-50" />
      </div>
      <h2 className="text-4xl font-black mt-2">{value}</h2>
    </div>
  );
}
