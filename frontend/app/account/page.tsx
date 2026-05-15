"use client";

import { useState } from "react";
import Link from "next/link";
import { useMyReservations, useCancelReservation } from "@/hooks/useReservations";
import { useMyEnquiries } from "@/hooks/useEnquiries";

const reservationStatusClasses = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "approved":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "rejected":
    case "cancelled":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const enquiryStatusClasses = (status: string) => {
  switch (status) {
    case "unread":
      return "bg-muted text-muted-foreground border-border";
    case "read":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "replied":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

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
        <h1 className="text-2xl font-bold text-foreground">My Account</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your reservations, enquiries, and profile.</p>
      </div>

      <div className="bg-card rounded-none border border-border shadow-sm flex flex-col md:flex-row min-h-[500px]">
        <div className="w-full md:w-64 bg-muted border-b md:border-b-0 md:border-r border-border p-3 space-y-1">
          <button onClick={() => setActiveTab("reservations")} className={`w-full text-left px-3 py-2 rounded-none text-sm font-medium transition-colors ${activeTab === "reservations" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background"}`}>My Reservations</button>
          <button onClick={() => setActiveTab("enquiries")} className={`w-full text-left px-3 py-2 rounded-none text-sm font-medium transition-colors ${activeTab === "enquiries" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background"}`}>Product Enquiries</button>
          <button onClick={() => setActiveTab("settings")} className={`w-full text-left px-3 py-2 rounded-none text-sm font-medium transition-colors ${activeTab === "settings" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background"}`}>Account Settings</button>
        </div>

        <div className="flex-1 p-4 md:p-6">
          {activeTab === "reservations" && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">Active &amp; Past Reservations</h2>
              {isLoadingReservations ? (
                <p className="text-muted-foreground text-sm">Loading reservations...</p>
              ) : !reservations || reservations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  You have no reservations. <br/> <Link href="/" className="text-primary hover:underline">Browse the catalog.</Link>
                </div>
              ) : (
                <div className="divide-y divide-border border border-border bg-card">
                  {reservations.map((res) => (
                    <div key={res.id} className="grid gap-3 px-3 py-2 text-sm hover:bg-muted/50 md:grid-cols-[1fr_auto] md:items-center">
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{res.product_name}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Reserved <span className="font-mono">{new Date(res.created_at).toLocaleDateString()}</span>
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 md:justify-end">
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Qty</p>
                          <p className="font-mono text-sm text-foreground">{res.quantity}</p>
                        </div>
                        <span className={`rounded-none border px-2 py-1 text-xs font-semibold uppercase ${reservationStatusClasses(res.status)}`}>
                          {res.status}
                        </span>
                        {res.status === 'pending' && (
                          <button 
                            onClick={() => handleCancel(res.id)}
                            disabled={cancelMutation.isPending}
                            className="rounded-none border border-destructive px-3 py-1 text-xs font-medium text-destructive hover:bg-destructive hover:text-destructive-foreground disabled:opacity-50"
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
            <div className="space-y-4">
              <div className="border-b border-border pb-2">
                <h2 className="text-lg font-semibold text-foreground">My Product Enquiries</h2>
              </div>
              
              {isLoadingEnquiries ? (
                <p className="text-muted-foreground text-sm">Loading enquiries...</p>
              ) : !enquiries || enquiries.length === 0 ? (
                <p className="text-muted-foreground text-center text-sm py-8">You haven&apos;t submitted any product enquiries yet.</p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="border border-border rounded-none bg-card shadow-sm">
                      <div className="flex justify-between items-start gap-3 border-b border-border px-3 py-2">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground text-sm truncate">{enq.product.name}</p>
                          <span className="text-xs text-muted-foreground font-mono">{new Date(enq.created_at).toLocaleString()}</span>
                        </div>
                        <span className={`rounded-none border px-2 py-1 text-xs font-semibold uppercase ${enquiryStatusClasses(enq.status)}`}>
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap px-3 py-2">{enq.message}</p>
                      {enq.admin_reply && (
                        <div className="mx-3 mb-3 border-l-4 border-primary bg-muted px-3 py-2 text-sm">
                          <span className="font-semibold text-foreground">Support Reply</span>
                          <p className="mt-1 text-foreground whitespace-pre-wrap">{enq.admin_reply}</p>
                          {enq.replied_at && (
                            <span className="text-xs text-muted-foreground font-mono block mt-2">Replied on {new Date(enq.replied_at).toLocaleString()}</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <p className="text-muted-foreground text-sm">Settings coming soon.</p>
          )}
        </div>
      </div>
    </div>
  );
}
