"use client";

import Link from "next/link";
import { useState } from "react";

// Mock Data for Reservations
const MOCK_RESERVATIONS = [
  { id: "RES-8830", customer: "sarah.j@example.com", product: "Apple iPhone 15", qty: 1, date: "Today, 08:30 AM", status: "PENDING" },
  { id: "RES-8829", customer: "mike_w@example.com", product: "Sony WH-1000XM4", qty: 1, date: "Yesterday", status: "APPROVED" },
  { id: "RES-8828", customer: "alex.d@example.com", product: "Anker 65W GaN", qty: 2, date: "Oct 24, 2023", status: "COMPLETED" },
  { id: "RES-8827", customer: "emily_r@example.com", product: "HP Pavilion 15", qty: 1, date: "Oct 23, 2023", status: "EXPIRED" },
];

export default function AdminReservations() {
  const [reservations, setReservations] = useState(MOCK_RESERVATIONS);
  const [filter, setFilter] = useState("ALL");

  const updateStatus = (id: string, newStatus: string) => {
    setReservations(reservations.map(res => 
      res.id === id ? { ...res, status: newStatus } : res
    ));
  };

  const filteredReservations = filter === "ALL" 
    ? reservations 
    : reservations.filter(res => res.status === filter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reservations Manager</h1>
          <p className="text-slate-500 text-sm mt-1">Approve holds and track customer pickups.</p>
        </div>
        <Link href="/admin/dashboard" className="px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors text-center w-full sm:w-auto">
          Back to Dashboard
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {["ALL", "PENDING", "APPROVED", "COMPLETED", "EXPIRED", "CANCELLED"].map((status) => (
          <button 
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border whitespace-nowrap transition-colors ${
              filter === status 
                ? 'bg-slate-900 border-slate-900 text-white' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <th className="px-6 py-4 font-semibold">Res ID</th>
              <th className="px-6 py-4 font-semibold">Customer</th>
              <th className="px-6 py-4 font-semibold">Product Details</th>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold text-center">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-slate-200">
            {filteredReservations.map((res) => (
              <tr key={res.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-mono text-xs text-slate-500">{res.id}</td>
                <td className="px-6 py-4 font-medium text-slate-900">{res.customer}</td>
                <td className="px-6 py-4">
                  <span className="text-slate-900">{res.product}</span>
                  <span className="text-slate-500 ml-1">(x{res.qty})</span>
                </td>
                <td className="px-6 py-4 text-slate-600">{res.date}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    res.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                    res.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                    res.status === 'COMPLETED' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {res.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                  {res.status === 'PENDING' && (
                    <>
                      <button onClick={() => updateStatus(res.id, 'APPROVED')} className="text-emerald-600 hover:text-emerald-800 font-medium text-xs uppercase tracking-wider bg-emerald-50 px-2 py-1 rounded border border-emerald-200">Approve</button>
                      <button onClick={() => updateStatus(res.id, 'CANCELLED')} className="text-rose-600 hover:text-rose-800 font-medium text-xs uppercase tracking-wider bg-rose-50 px-2 py-1 rounded border border-rose-200">Reject</button>
                    </>
                  )}
                  {res.status === 'APPROVED' && (
                    <>
                      <button onClick={() => updateStatus(res.id, 'COMPLETED')} className="text-blue-600 hover:text-blue-800 font-medium text-xs uppercase tracking-wider bg-blue-50 px-2 py-1 rounded border border-blue-200">Complete</button>
                      <button onClick={() => updateStatus(res.id, 'CANCELLED')} className="text-rose-600 hover:text-rose-800 font-medium text-xs uppercase tracking-wider bg-rose-50 px-2 py-1 rounded border border-rose-200">Cancel</button>
                    </>
                  )}
                  {(res.status === 'COMPLETED' || res.status === 'EXPIRED' || res.status === 'CANCELLED') && (
                    <span className="text-slate-400 text-xs italic">No actions</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}