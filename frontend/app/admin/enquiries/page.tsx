"use client";

import { useState } from "react";
import { useAdminEnquiries, useAdminUpdateEnquiry, EnquiryStatus } from "@/hooks/useEnquiries";

const inputClass = "h-9 rounded-none border border-border bg-card px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary";
const statusBadgeClass = (status: EnquiryStatus) => {
  if (status === "unread") return "bg-gray-100 text-gray-700";
  if (status === "read") return "bg-blue-100 text-blue-800";
  return "bg-green-100 text-green-800";
};

export default function AdminEnquiriesPage() {
  const [filter, setFilter] = useState<EnquiryStatus | ''>('');
  const { data: enquiries, isLoading } = useAdminEnquiries(filter);
  const updateMutation = useAdminUpdateEnquiry();

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [errorToast, setErrorToast] = useState("");

  const handleStatusChange = async (id: string, currentStatus: string, newStatus: EnquiryStatus) => {
    if (newStatus === 'unread') {
      setErrorToast("Cannot set status back to unread.");
      return;
    }
    setErrorToast("");
    try {
      await updateMutation.mutateAsync({ id, data: { status: newStatus } });
    } catch (err) {
      if (err instanceof Error) setErrorToast(err.message);
    }
  };

  const handleReplySubmit = async (id: string) => {
    setErrorToast("");
    try {
      await updateMutation.mutateAsync({ 
        id, 
        data: { admin_reply: replyText, status: 'replied' } 
      });
      setReplyingTo(null);
      setReplyText("");
    } catch (err) {
      if (err instanceof Error) setErrorToast(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">Enquiries</h1>
          <p className="mt-1 text-sm text-muted-foreground">Review customer questions and send admin replies.</p>
        </div>
        <select 
          value={filter} 
          onChange={(e) => setFilter(e.target.value as EnquiryStatus | '')}
          className={inputClass}
        >
          <option value="">All Statuses</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
        </select>
      </div>

      {errorToast && <div className="rounded-none border border-destructive/20 bg-destructive/10 p-3 text-sm font-bold text-destructive">{errorToast}</div>}

      <div className="bg-card rounded-none shadow-sm border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground animate-pulse">Loading enquiries...</div>
        ) : !enquiries || enquiries.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No enquiries found.</div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Customer</th>
                <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Product</th>
                <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Message</th>
                <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Status</th>
                <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {enquiries.map((enq) => (
                <tr key={enq.id} className="hover:bg-muted/50 align-top">
                  <td className="px-3 py-2">
                    <p className="font-semibold text-foreground">{enq.user.full_name}</p>
                    <p className="text-xs text-muted-foreground">{enq.user.email}</p>
                  </td>
                  <td className="px-3 py-2 font-medium text-foreground">{enq.product.name}</td>
                  <td className="px-3 py-2 max-w-sm">
                    <p className="whitespace-pre-wrap text-foreground">{enq.message}</p>
                    <span className="text-xs text-muted-foreground block mt-2">{new Date(enq.created_at).toLocaleString()}</span>
                    
                    {enq.admin_reply && (
                      <div className="mt-3 p-2 bg-muted/60 rounded-none text-foreground border border-border">
                        <span className="font-bold text-xs uppercase block mb-1">Reply:</span>
                        <p className="whitespace-pre-wrap">{enq.admin_reply}</p>
                        {enq.replied_at && <span className="mt-2 block text-xs text-muted-foreground">{new Date(enq.replied_at).toLocaleString()}</span>}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, enq.status, e.target.value as EnquiryStatus)}
                      disabled={enq.status === 'replied' || updateMutation.isPending}
                      className={`h-8 rounded-none border-0 px-2 text-xs font-medium uppercase focus:ring-0 cursor-pointer disabled:opacity-75 ${statusBadgeClass(enq.status)}`}
                    >
                      <option value="unread" disabled>UNREAD</option>
                      <option value="read" disabled={enq.status === 'replied'}>READ</option>
                      <option value="replied" disabled>REPLIED</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    {enq.status !== 'replied' && replyingTo !== enq.id && (
                      <button 
                        onClick={() => { setReplyingTo(enq.id); setReplyText(enq.admin_reply || ""); }}
                        className="h-8 rounded-none bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90"
                      >
                        Reply
                      </button>
                    )}
                    {replyingTo === enq.id && (
                      <div className="mt-2 space-y-2 min-w-[200px]">
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full rounded-none border border-border bg-background p-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary"
                          rows={3}
                          placeholder="Type response..."
                        />
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleReplySubmit(enq.id)}
                            disabled={!replyText.trim() || updateMutation.isPending}
                            className="h-8 rounded-none bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                          >
                            Send
                          </button>
                          <button 
                            onClick={() => setReplyingTo(null)}
                            className="h-8 rounded-none border border-border bg-muted px-3 text-xs font-bold text-foreground hover:bg-border"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
