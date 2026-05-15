"use client";

import { useState } from "react";
import { useAdminReservations, useReservationAction } from "@/hooks/useAdminReservations";

const statusBadgeClass = (status: string) => {
  if (status === "pending") return "bg-amber-100 text-amber-800";
  if (status === "approved") return "bg-blue-100 text-blue-800";
  if (status === "completed") return "bg-green-100 text-green-800";
  if (status === "cancelled") return "bg-red-100 text-red-800";
  return "bg-gray-100 text-gray-700";
};

export default function AdminReservationsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: reservations, isLoading } = useAdminReservations(statusFilter);
  const actionMutation = useReservationAction();
  const [error, setError] = useState<string | null>(null);

  const performAction = async (id: string, action: 'approve' | 'reject' | 'cancel' | 'complete') => {
    if (['complete', 'cancel', 'reject'].includes(action)) {
      if (!confirm(`Are you sure you want to ${action} this reservation?`)) return;
    }

    setError(null);
    try {
      await actionMutation.mutateAsync({ id, action });
    } catch (err) {
      if (err instanceof Error) setError(err.message);
    }
  };

  if (isLoading) return <div className="p-8 text-muted-foreground animate-pulse font-bold uppercase tracking-widest text-xs">Loading Reservations...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-3xl font-extrabold text-foreground tracking-tight">Reservations</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage stock locks and fulfill customer orders.</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Filter Status</label>
          <select 
            className="h-9 rounded-none border border-border bg-card px-3 text-sm font-medium text-foreground shadow-sm outline-none focus:ring-1 focus:ring-primary"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {error && <div className="rounded-none border border-destructive/20 bg-destructive/10 p-3 text-sm font-bold text-destructive">{error}</div>}

      <div className="bg-card border border-border rounded-none overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-3 py-2 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Reservation Details</th>
                <th className="px-3 py-2 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Inventory Snapshot</th>
                <th className="px-3 py-2 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Qty</th>
                <th className="px-3 py-2 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reservations?.map((res) => (
                <tr key={res.id} className="align-top hover:bg-muted/50 transition-colors">
                  <td className="px-3 py-2 space-y-2">
                    <div>
                      <p className="font-bold text-foreground">{res.product.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{res.product.sku}</p>
                    </div>
                    <div className="text-xs space-y-1">
                      <p className="text-muted-foreground">Customer: <span className="text-foreground font-bold">{res.customer.email}</span></p>
                      <p className="text-muted-foreground">Created: <span className="text-foreground font-medium">{new Date(res.created_at).toLocaleDateString()}</span></p>
                      {res.expires_at && (res.status === 'pending' || res.status === 'approved') && (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-none bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                          Expires: {new Date(res.expires_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="mt-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-none text-xs font-medium uppercase ${statusBadgeClass(res.status)}`}>
                        {res.status}
                      </span>
                    </div>
                  </td>

                  <td className="px-3 py-2">
                    <div className="bg-muted/50 p-3 rounded-none border border-border text-[10px] font-mono space-y-1.5">
                      <div className="flex justify-between"><span>Total Stock:</span> <span className="font-bold">{res.product_total_stock}</span></div>
                      <div className="flex justify-between text-foreground"><span>Reserved:</span> <span className="font-bold">{res.product_reserved_qty}</span></div>
                      <div className="flex justify-between text-primary font-black border-t border-border mt-1.5 pt-1.5">
                        <span>Available:</span> <span>{res.product_available_qty}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-2 text-right">
                    <span className="font-mono text-xl font-black text-foreground">{res.quantity}</span>
                  </td>

                  <td className="px-3 py-2">
                    <div className="flex flex-col items-end gap-2">
                      {res.status === 'pending' && (
                        <div className="flex flex-wrap justify-end gap-2">
                          <button 
                            onClick={() => performAction(res.id, 'approve')} 
                            className="h-8 rounded-none bg-primary px-3 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                          >Approve</button>
                          <button 
                            onClick={() => performAction(res.id, 'reject')} 
                            className="h-8 rounded-none border border-border bg-muted px-3 text-[10px] font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-border"
                          >Reject</button>
                          <button 
                            onClick={() => performAction(res.id, 'cancel')} 
                            className="h-8 rounded-none border border-destructive/20 px-3 text-[10px] font-bold uppercase tracking-wider text-destructive transition-colors hover:bg-destructive/10"
                          >Cancel</button>
                        </div>
                      )}

                      {res.status === 'approved' && (
                        <div className="flex flex-wrap justify-end gap-2">
                          <button 
                            onClick={() => performAction(res.id, 'complete')} 
                            className="h-8 rounded-none bg-primary px-3 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                          >Complete Sale</button>
                          <button 
                            onClick={() => performAction(res.id, 'cancel')} 
                            className="h-8 rounded-none border border-destructive/20 px-3 text-[10px] font-bold uppercase tracking-wider text-destructive transition-colors hover:bg-destructive/10"
                          >Cancel</button>
                        </div>
                      )}

                      {['completed', 'cancelled', 'rejected', 'expired'].includes(res.status) && (
                        <span className="text-muted-foreground font-bold text-[10px] uppercase tracking-widest opacity-50 italic">Terminal State</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
