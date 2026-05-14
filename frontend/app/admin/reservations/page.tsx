"use client";

import { useState } from "react";
import { useAdminReservations, useReservationAction } from "@/hooks/useAdminReservations";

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

  if (isLoading) return <div className="p-10 text-muted-foreground animate-pulse font-bold uppercase tracking-widest text-xs">Loading Reservations...</div>;

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Admin Reservations</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage stock locks and fulfill customer orders.</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Filter Status</label>
          <select 
            className="bg-card border border-border text-foreground text-sm rounded-xl px-4 py-2 focus:ring-2 focus:ring-primary outline-none font-medium shadow-sm"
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

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 text-sm font-bold">{error}</div>}

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Reservation Details</th>
                <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Inventory Snapshot</th>
                <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Qty</th>
                <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reservations?.map((res) => (
                <tr key={res.id} className="align-top hover:bg-muted/30 transition-colors">
                  <td className="p-4 space-y-3">
                    <div>
                      <p className="font-bold text-foreground text-base">{res.product.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{res.product.sku}</p>
                    </div>
                    <div className="text-xs space-y-1">
                      <p className="text-muted-foreground">Customer: <span className="text-foreground font-bold">{res.customer.email}</span></p>
                      <p className="text-muted-foreground">Created: <span className="text-foreground font-medium">{new Date(res.created_at).toLocaleDateString()}</span></p>
                      {res.expires_at && (res.status === 'pending' || res.status === 'approved') && (
                        <p className="text-orange-600 font-black mt-2 inline-flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded border border-orange-100 uppercase text-[10px]">
                          Expires: {new Date(res.expires_at).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="mt-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10px] font-black uppercase border
                        ${res.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                        ${res.status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                        ${res.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                        ${['cancelled', 'rejected'].includes(res.status) ? 'bg-muted text-muted-foreground border-border' : ''}
                      `}>
                        {res.status}
                      </span>
                    </div>
                  </td>

                  <td className="p-4">
                    <div className="bg-muted/50 p-3 rounded-xl border border-border text-[10px] font-mono space-y-1.5 shadow-inner">
                      <div className="flex justify-between"><span>Total Stock:</span> <span className="font-bold">{res.product_total_stock}</span></div>
                      <div className="flex justify-between text-orange-600"><span>Reserved:</span> <span className="font-bold">{res.product_reserved_qty}</span></div>
                      <div className="flex justify-between text-primary font-black border-t border-border mt-1.5 pt-1.5">
                        <span>Available:</span> <span>{res.product_available_qty}</span>
                      </div>
                    </div>
                  </td>

                  <td className="p-4 text-right">
                    <span className="text-xl font-black text-foreground">{res.quantity}</span>
                  </td>

                  <td className="p-4">
                    <div className="flex flex-col items-end gap-2">
                      {res.status === 'pending' && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => performAction(res.id, 'approve')} 
                            className="bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm"
                          >Approve</button>
                          <button 
                            onClick={() => performAction(res.id, 'reject')} 
                            className="bg-muted text-foreground px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-border transition-colors border border-border"
                          >Reject</button>
                          <button 
                            onClick={() => performAction(res.id, 'cancel')} 
                            className="text-destructive px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-destructive/10 transition-colors border border-destructive/20"
                          >Cancel</button>
                        </div>
                      )}

                      {res.status === 'approved' && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => performAction(res.id, 'complete')} 
                            className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-emerald-700 transition-colors shadow-sm"
                          >Complete Sale</button>
                          <button 
                            onClick={() => performAction(res.id, 'cancel')} 
                            className="text-destructive px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-destructive/10 transition-colors border border-destructive/20"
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
