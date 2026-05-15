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
  created_at?: string;
}

const movementBadgeClass = (type: string) => {
  if (type === "stock_in") return "bg-green-100 text-green-800";
  if (type === "stock_out" || type === "damaged") return "bg-red-100 text-red-800";
  if (type === "reserved") return "bg-blue-100 text-blue-800";
  if (type === "cancelled") return "bg-gray-100 text-gray-700";
  return "bg-amber-100 text-amber-800";
};

export default function AdminDashboard() {
  const { data: metrics, isLoading } = useAdminDashboard();

  if (isLoading) return <div className="p-8 text-xs font-bold uppercase tracking-widest text-muted-foreground">Loading dashboard...</div>;
  if (!metrics) return <div className="p-8 text-sm font-bold text-destructive">Failed to load metrics.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">Real-time metrics from the backend service.</p>
        </div>
        <Link href="/admin/settings" className="inline-flex h-9 items-center gap-2 rounded-none border border-border bg-card px-4 text-sm font-bold text-foreground shadow-sm hover:bg-muted">
          <Settings className="w-4 h-4" strokeWidth={1.5} /> Shop Settings
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Products</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <MetricCard label="Total Products" value={metrics.total_products} icon={Package} color="border-l-primary" />
        <MetricCard label="Active Products" value={metrics.active_products} icon={Package} color="border-blue-500" />
        <MetricCard label="Low Stock" value={metrics.low_stock_count} icon={AlertTriangle} color="border-amber-500" />
        <MetricCard label="Out of Stock" value={metrics.out_of_stock_count} icon={XCircle} color="border-red-500" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Reservations</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Link href="/admin/reservations" className="block">
            <MetricCard label="Pending" value={metrics.pending_reservations} icon={Clock} color="border-amber-500" />
          </Link>
          <MetricCard label="Approved" value={metrics.approved_reservations} icon={CheckCircle} color="border-blue-500" />
          <MetricCard label="Completed" value={metrics.completed_reservations} icon={Package} color="border-green-500" />
          <MetricCard label="Rejected" value={metrics.rejected_reservations} icon={XCircle} color="border-gray-400" />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-4">
        <Link href="/admin/enquiries" className="block">
          <MetricCard label="Unread Enquiries" value={metrics.unread_enquiries} icon={Send} color="border-l-primary" />
        </Link>
      </div>
      
      <div className="overflow-hidden rounded-none border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2">
            <h2 className="text-sm font-bold text-foreground">Recent Stock Movements</h2>
            <Link href="/admin/inventory" className="flex items-center text-xs font-bold text-primary hover:underline">View All <ArrowRight className="ml-1 h-3 w-3" strokeWidth={1.5} /></Link>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border">
            <tr>
              <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Product</th>
              <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Type</th>
              <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Qty</th>
              <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Time</th>
            </tr>
          </thead>
            <tbody className="divide-y divide-border">
                {metrics.recent_stock_movements.map((move: Movement) => (
                    <tr key={move.id} className="hover:bg-muted/50">
                        <td className="px-3 py-2 font-medium text-foreground">{move.product_name}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex items-center rounded-none px-2 py-0.5 text-xs font-medium uppercase ${movementBadgeClass(move.movement_type)}`}>
                            {move.movement_type.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-foreground">{move.quantity}</td>
                        <td className="px-3 py-2 text-xs text-muted-foreground">{move.created_at ? new Date(move.created_at).toLocaleString() : "Not recorded"}</td>
                    </tr>
                ))}
                {metrics.recent_stock_movements.length === 0 && (
                  <tr>
                    <td className="px-3 py-6 text-center text-sm text-muted-foreground" colSpan={4}>No stock movements yet.</td>
                  </tr>
                )}
            </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color }: MetricCardProps) {
  return (
    <div className={`rounded-none border border-l-4 border-y-border border-r-border bg-card p-4 shadow-sm ${color}`}>
      <div className="flex justify-between items-start">
        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
        <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <h2 className="mt-2 font-mono text-3xl font-black text-foreground">{value}</h2>
    </div>
  );
}
