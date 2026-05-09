"use client";

import { useState } from "react";
import Link from "next/link";
import { useMyReservations, useCancelReservation } from "@/hooks/useReservations";
import { useMyEnquiries } from "@/hooks/useEnquiries";

export default function CustomerDashboard() {
  const [activeTab, setActiveTab] = useState<"reservations" | "enquiries" | "settings">("reservations");
  
  const { data: reservations, isLoading: isLoadingReservations } = useMyReservations();
  const cancelMutation = useCancelReservation();
  
  const { data: enquiries, isLoading: isLoadingEnquiries } = useMyEnquiries();

  const handleCancel = (id: string) => {
    if (confirm("Are you sure you want to cancel this reservation?")) {
      cancelMutation.mutate(id);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your reservations, enquiries, and profile.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row min-h-[500px]">
        <div className="w-full md:w-64 bg-slate-50 border-r border-slate-200 p-4 space-y-2">
          <button onClick={() => setActiveTab("reservations")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "reservations" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"}`}>📦 My Reservations</button>
          <button onClick={() => setActiveTab("enquiries")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "enquiries" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"}`}>💬 Product Enquiries</button>
          <button onClick={() => setActiveTab("settings")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "settings" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"}`}>⚙️ Account Settings</button>
        </div>

        <div className="flex-1 p-6 md:p-8">
          {activeTab === "reservations" && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">Active & Past Reservations</h2>
              {isLoadingReservations ? (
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

          {activeTab === "enquiries" && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-2">
                <h2 className="text-lg font-semibold text-slate-800">My Product Enquiries</h2>
              </div>
              
              {isLoadingEnquiries ? (
                <p className="text-slate-500">Loading enquiries...</p>
              ) : !enquiries || enquiries.length === 0 ? (
                <p className="text-slate-500 text-center py-8">You haven&apos;t submitted any product enquiries yet.</p>
              ) : (
                <div className="space-y-4">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="p-4 border border-slate-200 rounded-lg bg-white shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-semibold text-slate-800">{enq.product.name}</p>
                          <span className="text-xs text-slate-500">{new Date(enq.created_at).toLocaleString()}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${enq.status === 'unread' ? 'bg-slate-100 text-slate-600' : enq.status === 'read' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{enq.message}</p>
                      {enq.admin_reply && (
                        <div className="mt-4 p-3 bg-slate-50 border-l-4 border-emerald-500 text-sm">
                          <span className="font-semibold text-emerald-700">Support Reply:</span>
                          <p className="mt-1 text-slate-700 whitespace-pre-wrap">{enq.admin_reply}</p>
                          <span className="text-xs text-slate-400 block mt-2">Replied on: {new Date(enq.replied_at!).toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <p className="text-slate-500">Settings coming soon.</p>
          )}
        </div>
      </div>
    </div>
  );
}
