"use client";

import { useState } from "react";
import Link from "next/link";
import { useMyReservations, useCancelReservation } from "@/hooks/useReservations";

export default function CustomerDashboard() {
  const [activeTab, setActiveTab] = useState<"reservations" | "enquiries" | "settings">("reservations");
  const { data: reservations, isLoading } = useMyReservations();
  const cancelMutation = useCancelReservation();

  const handleCancel = (id: string) => {
    if (confirm("Are you sure you want to cancel this reservation?")) {
      cancelMutation.mutate(id);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your reservations and profile.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex min-h-[500px]">
        {/* Sidebar */}
        <div className="w-64 bg-slate-50 border-r border-slate-200 p-4 space-y-2">
          <button onClick={() => setActiveTab("reservations")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium ${activeTab === "reservations" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"}`}>📦 My Reservations</button>
          <button onClick={() => setActiveTab("settings")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium ${activeTab === "settings" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"}`}>⚙️ Account Settings</button>
        </div>

        {/* Content */}
        <div className="flex-1 p-8">
          {activeTab === "reservations" && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">Active & Past Reservations</h2>
              
              {isLoading ? (
                <p className="text-slate-500">Loading reservations...</p>
              ) : !reservations || reservations.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  You have no reservations. <br/> <Link href="/" className="text-emerald-600 hover:underline">Browse the catalog.</Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {reservations.map((res) => (
                    <div key={res.id} className="flex justify-between items-center p-4 border border-slate-200 rounded-lg">
                      <div>
                        <p className="font-semibold text-slate-800">{res.product_name} <span className="text-slate-500 font-normal text-sm">(Qty: {res.quantity})</span></p>
                        <p className="text-xs text-slate-500 mt-1">Reserved: {new Date(res.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${res.status === 'pending' ? 'bg-amber-100 text-amber-700' : res.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                          {res.status}
                        </span>
                        {res.status === 'pending' && (
                          <button 
                            onClick={() => handleCancel(res.id)}
                            disabled={cancelMutation.isPending}
                            className="text-sm text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab === "settings" && (<p className="text-slate-500">Settings coming soon.</p>)}
        </div>
      </div>
    </div>
  );
}
