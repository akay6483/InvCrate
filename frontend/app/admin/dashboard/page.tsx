"use client";

import Link from "next/link";

// Mock Data for the Dashboard KPIs and Tables
const KPI_DATA = {
  totalProducts: 124,
  lowStock: 8,
  outOfStock: 3,
  pendingReservations: 5,
};

const RECENT_MOVEMENTS = [
  { id: "MOV-101", product: "Sony WH-1000XM4", type: "STOCK_IN", qty: "+10", date: "Today, 10:30 AM", user: "Admin" },
  { id: "MOV-102", product: "HP Pavilion 15", type: "RESERVED", qty: "-1", date: "Today, 09:15 AM", user: "System" },
  { id: "MOV-103", product: "Anker 65W GaN", type: "STOCK_OUT", qty: "-2", date: "Yesterday, 4:00 PM", user: "Admin" },
  { id: "MOV-104", product: "Mi Smart Band 8", type: "ADJUSTMENT", qty: "-1", date: "Yesterday, 2:30 PM", user: "Admin" },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-8">
      {/* Dashboard Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="text-slate-500 text-sm mt-1">Real-time store metrics and recent activity.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-50">
            Export Report
          </button>
          <button className="bg-emerald-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-emerald-700">
            + New Adjustment
          </button>
        </div>
      </div>

      {/* KPI Cards (Zoho Style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
          <p className="text-sm font-medium text-slate-500">Total Products</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{KPI_DATA.totalProducts}</p>
        </div>
        
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <p className="text-sm font-medium text-slate-500">Low Stock Alerts</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{KPI_DATA.lowStock}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-rose-500">
          <p className="text-sm font-medium text-slate-500">Out of Stock</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{KPI_DATA.outOfStock}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-slate-500">Pending Reservations</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{KPI_DATA.pendingReservations}</p>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Recent Stock Movements (The Audit Ledger) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <h2 className="font-semibold text-slate-800">Recent Stock Movements</h2>
            <Link href="/admin/inventory" className="text-sm text-emerald-600 font-medium hover:underline">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-slate-500">
                  <th className="px-6 py-3 font-medium">Product</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Qty</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {RECENT_MOVEMENTS.map((movement) => (
                  <tr key={movement.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-700">{movement.product}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        movement.type === 'STOCK_IN' ? 'bg-emerald-100 text-emerald-700' :
                        movement.type === 'STOCK_OUT' ? 'bg-orange-100 text-orange-700' :
                        movement.type === 'RESERVED' ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {movement.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">{movement.qty}</td>
                    <td className="px-6 py-4 text-slate-500">{movement.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions & Enquiries Panel */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="font-semibold text-slate-800 mb-4">New Enquiries</h2>
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-sm font-medium text-slate-800">Do you have the A54 in black?</p>
                <p className="text-xs text-slate-500 mt-1">From: john@example.com</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-sm font-medium text-slate-800">Can I reserve two monitors?</p>
                <p className="text-xs text-slate-500 mt-1">From: sarah@example.com</p>
              </div>
              <Link href="/admin/enquiries" className="block text-center text-sm text-emerald-600 font-medium hover:underline mt-2">
                View Enquiry Inbox →
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}