"use client";

import Link from "next/link";
import { useState } from "react";

// Mock Data for Customer Enquiries
const MOCK_ENQUIRIES = [
  { 
    id: "ENQ-093", 
    customer: "alice@example.com", 
    product: "Sony WH-1000XM4 Wireless Headphones", 
    message: "Do you offer student discounts on this model?", 
    date: "Today, 10:15 AM", 
    status: "Unread" 
  },
  { 
    id: "ENQ-092", 
    customer: "bob.smith@example.com", 
    product: "Samsung A54", 
    // This is a simulated XSS payload to prove React safely escapes it
    message: "<script>alert('XSS Vulnerability!');</script> Do you have the black variant?", 
    date: "Yesterday, 3:45 PM", 
    status: "Read" 
  },
  { 
    id: "ENQ-091", 
    customer: "charlie_d@example.com", 
    product: "HP Pavilion 15", 
    message: "Can the RAM be upgraded to 32GB before purchase?", 
    date: "Oct 24, 2023", 
    status: "Replied" 
  },
];

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState(MOCK_ENQUIRIES);

  const markAsRead = (id: string) => {
    setEnquiries(enquiries.map(enq => 
      enq.id === id ? { ...enq, status: "Read" } : enq
    ));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Enquiry Inbox</h1>
          <p className="text-slate-500 text-sm mt-1">Review and respond to customer product questions.</p>
        </div>
        <Link href="/admin/dashboard" className="px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
          Back to Dashboard
        </Link>
      </div>

      {/* Inbox List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
        {enquiries.map((enq) => (
          <div 
            key={enq.id} 
            className={`p-6 border-b border-slate-200 last:border-0 transition-colors ${
              enq.status === 'Unread' ? 'bg-slate-50' : 'bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-slate-900">{enq.customer}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    enq.status === 'Unread' ? 'bg-emerald-100 text-emerald-700' :
                    enq.status === 'Replied' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {enq.status}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Regarding: <Link href="#" className="text-emerald-600 hover:underline">{enq.product}</Link>
                </p>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap">{enq.date}</span>
            </div>

            {/* SECURE RENDERING: React escapes this payload automatically */}
            <div className="bg-white border border-slate-200 rounded-md p-4 mb-4">
              <p className="text-sm text-slate-700 font-mono whitespace-pre-wrap">
                {enq.message}
              </p>
            </div>

            <div className="flex gap-3">
              <button className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-sm font-medium hover:bg-slate-800 transition-colors">
                Reply via Email
              </button>
              {enq.status === 'Unread' && (
                <button 
                  onClick={() => markAsRead(enq.id)}
                  className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md text-sm font-medium hover:bg-slate-50 transition-colors"
                >
                  Mark as Read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}