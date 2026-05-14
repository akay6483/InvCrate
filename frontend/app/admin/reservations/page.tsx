"use client";

import { useState } from "react";
import { useAdminReservations, useReservationAction } from "@/hooks/useAdminReservations";

export default function AdminReservationsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: reservations, isLoading } = useAdminReservations(statusFilter);
  const actionMutation = useReservationAction();
  const [error, setError] = useState<string | null>(null);

  const performAction = async (id: string, action: 'approve' | 'reject' | 'cancel' | 'complete') => {
    // REQUIREMENT: Confirm dialog before high-impact transitions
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

  if (isLoading) return <div className="p-10 text-slate-500">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin Reservations</h1>
          <p className="text-slate-500">Manage stock locks and fulfill customer orders.</p>
        </div>

        {/* REQUIREMENT: Status filter dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-bold text-slate-600 uppercase">Filter Status:</label>
          <select 
            className="border p-2 rounded-md bg-white text-sm"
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

      {error && <div className="p-4 bg-red-50 text-red-700 rounded border border-red-200">{error}</div>}

      <div className="bg-white border rounded-lg overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-4 font-bold text-slate-600">Reservation Details</th>
              <th className="p-4 font-bold text-slate-600">Inventory Snapshot</th>
              <th className="p-4 font-bold text-slate-600 text-right">Qty</th>
              <th className="p-4 font-bold text-slate-600 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {reservations?.map((res) => (
              <tr key={res.id} className="align-top hover:bg-slate-50/50">
                {/* Details Column */}
                <td className="p-4 space-y-2">
                  <div>
                    <p className="font-bold text-slate-900">{res.product.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{res.product.sku}</p>
                  </div>
                  <div className="text-xs">
                    <p className="text-slate-500">Customer: <span className="text-slate-700 font-medium">{res.customer.email}</span></p>
                    <p className="text-slate-500">Created: {new Date(res.created_at).toLocaleDateString()}</p>
                    {/* REQUIREMENT: Prominent expiry for PENDING/APPROVED */}
                    {res.expires_at && (res.status === 'pending' || res.status === 'approved') && (
                      <p className="text-orange-600 font-bold mt-1">Expires: {new Date(res.expires_at).toLocaleString()}</p>
                    )}
                  </div>
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase border
                    ${res.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                    ${res.status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                    ${res.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                    ${['cancelled', 'rejected'].includes(res.status) ? 'bg-slate-50 text-slate-500 border-slate-200' : ''}
                  `}>
                    {res.status}
                  </span>
                </td>

                {/* REQUIREMENT: Stock Snapshot Display */}
                <td className="p-4">
                  <div className="bg-slate-100 p-2 rounded text-[10px] font-mono space-y-1">
                    <div className="flex justify-between"><span>Total Stock:</span> <span>{res.product_total_stock}</span></div>
                    <div className="flex justify-between text-orange-600"><span>Reserved:</span> <span>{res.product_reserved_qty}</span></div>
                    <div className="flex justify-between text-emerald-700 font-bold border-t border-slate-200 pt-1">
                      <span>Available:</span> <span>{res.product_available_qty}</span>
                    </div>
                  </div>
                </td>

                <td className="p-4 text-right font-bold text-lg text-slate-700">{res.quantity}</td>

                {/* REQUIREMENT: Action buttons gated by status */}
                <td className="p-4 text-right space-y-2">
                  <div className="flex flex-col items-end gap-2">
                    {res.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => performAction(res.id, 'approve')} className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-blue-700">Approve</button>
                        <button onClick={() => performAction(res.id, 'reject')} className="bg-slate-200 text-slate-700 px-3 py-1 rounded text-xs font-bold hover:bg-slate-300">Reject</button>
                        <button onClick={() => performAction(res.id, 'cancel')} className="border border-red-200 text-red-600 px-3 py-1 rounded text-xs font-bold hover:bg-red-50">Cancel</button>
                      </div>
                    )}

                    {res.status === 'approved' && (
                      <div className="flex gap-2">
                        <button onClick={() => performAction(res.id, 'complete')} className="bg-emerald-600 text-white px-3 py-1 rounded text-xs font-bold hover:bg-emerald-700">Complete Sale</button>
                        <button onClick={() => performAction(res.id, 'cancel')} className="border border-red-200 text-red-600 px-3 py-1 rounded text-xs font-bold hover:bg-red-50">Cancel</button>
                      </div>
                    )}

                    {['completed', 'cancelled', 'rejected', 'expired'].includes(res.status) && (
                      <span className="text-slate-400 italic text-xs">Terminal State</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}