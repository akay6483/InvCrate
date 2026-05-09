"use client";

import { useState } from "react";
import { useAdminEnquiries, useAdminUpdateEnquiry, EnquiryStatus } from "@/hooks/useEnquiries";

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
    <div className="max-w-6xl mx-auto p-8 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Enquiries Management</h1>
        <select 
          value={filter} 
          onChange={(e) => setFilter(e.target.value as EnquiryStatus | '')}
          className="border border-slate-300 rounded-md px-3 py-1.5 text-sm focus:ring-emerald-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="replied">Replied</option>
        </select>
      </div>

      {errorToast && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">{errorToast}</div>}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 animate-pulse">Loading enquiries...</div>
        ) : !enquiries || enquiries.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No enquiries found.</div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-4 font-medium">Customer</th>
                <th className="p-4 font-medium">Product</th>
                <th className="p-4 font-medium">Message</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {enquiries.map((enq) => (
                <tr key={enq.id} className="hover:bg-slate-50 align-top">
                  <td className="p-4">
                    <p className="font-semibold text-slate-900">{enq.user.full_name}</p>
                    <p className="text-xs text-slate-500">{enq.user.email}</p>
                  </td>
                  <td className="p-4 font-medium text-slate-700">{enq.product.name}</td>
                  <td className="p-4 max-w-xs">
                    {/* CRITICAL: Rendered exclusively as plain text for XSS safety. */}
                    <p className="text-slate-800 whitespace-pre-wrap">{enq.message}</p>
                    <span className="text-xs text-slate-400 block mt-2">{new Date(enq.created_at).toLocaleString()}</span>
                    
                    {enq.admin_reply && (
                      <div className="mt-3 p-2 bg-emerald-50 rounded text-emerald-800 border border-emerald-100">
                        <span className="font-bold text-xs uppercase block mb-1">Reply:</span>
                        <p className="whitespace-pre-wrap">{enq.admin_reply}</p>
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, enq.status, e.target.value as EnquiryStatus)}
                      disabled={enq.status === 'replied' || updateMutation.isPending}
                      className={`text-xs font-bold rounded-full px-2 py-1 border-0 focus:ring-0 cursor-pointer ${enq.status === 'unread' ? 'bg-slate-200 text-slate-700' : enq.status === 'read' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'} disabled:opacity-75`}
                    >
                      <option value="unread" disabled>UNREAD</option>
                      <option value="read" disabled={enq.status === 'replied'}>READ</option>
                      <option value="replied" disabled>REPLIED</option>
                    </select>
                  </td>
                  <td className="p-4">
                    {enq.status !== 'replied' && replyingTo !== enq.id && (
                      <button 
                        onClick={() => { setReplyingTo(enq.id); setReplyText(enq.admin_reply || ""); }}
                        className="text-emerald-600 hover:text-emerald-800 font-medium text-sm"
                      >
                        Reply
                      </button>
                    )}
                    {replyingTo === enq.id && (
                      <div className="mt-2 space-y-2 min-w-[200px]">
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full text-sm border border-slate-300 rounded p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                          rows={3}
                          placeholder="Type response..."
                        />
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleReplySubmit(enq.id)}
                            disabled={!replyText.trim() || updateMutation.isPending}
                            className="bg-emerald-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Send
                          </button>
                          <button 
                            onClick={() => setReplyingTo(null)}
                            className="bg-slate-200 text-slate-700 px-3 py-1 rounded text-xs font-medium hover:bg-slate-300"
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