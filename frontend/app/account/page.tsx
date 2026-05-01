"use client";

import { useState } from "react";
import Link from "next/link";

// Mock Data for the Customer
const MOCK_RESERVATIONS = [
  { id: "RES-8829", product: "Sony WH-1000XM4", qty: 1, status: "APPROVED", date: "Oct 24, 2023", expiry: "Oct 26, 2023" },
  { id: "RES-8750", product: "HP Pavilion 15", qty: 1, status: "PENDING", date: "Oct 25, 2023", expiry: "Oct 27, 2023" },
  { id: "RES-8102", product: "Anker 65W GaN", qty: 2, status: "COMPLETED", date: "Oct 10, 2023", expiry: "-" },
];

const MOCK_ENQUIRIES = [
  { id: "ENQ-092", product: "Samsung A54", message: "Do you have the black color variant in stock?", date: "Oct 23, 2023", status: "Answered" },
];

export default function CustomerDashboard() {
  const [activeTab, setActiveTab] = useState<"reservations" | "enquiries" | "settings">("reservations");

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your reservations, enquiries, and profile settings.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[500px]">
        
        {/* Sidebar Navigation */}
        <div className="w-full md:w-64 bg-slate-50 border-r border-slate-200 p-4 space-y-2">
          <button 
            onClick={() => setActiveTab("reservations")}
            className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "reservations" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            📦 My Reservations
          </button>
          <button 
            onClick={() => setActiveTab("enquiries")}
            className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "enquiries" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            💬 Product Enquiries
          </button>
          <button 
            onClick={() => setActiveTab("settings")}
            className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === "settings" ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            ⚙️ Account Settings
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 md:p-8">
          
          {/* TAB: RESERVATIONS */}
          {activeTab === "reservations" && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2">Active & Past Reservations</h2>
              
              {MOCK_RESERVATIONS.length === 0 ? (
                <div className="text-center py-12 text-slate-500">You have no reservations. <br/> <Link href="/" className="text-emerald-600 hover:underline">Browse the catalog.</Link></div>
              ) : (
                <div className="space-y-4">
                  {MOCK_RESERVATIONS.map((res) => (
                    <div key={res.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border border-slate-200 rounded-lg hover:border-emerald-200 transition-colors">
                      <div>
                        <p className="font-semibold text-slate-800">{res.product} <span className="text-slate-500 font-normal text-sm">(Qty: {res.qty})</span></p>
                        <p className="text-xs text-slate-500 mt-1">Reserved: {res.date} • Expires: {res.expiry}</p>
                      </div>
                      <div className="mt-3 sm:mt-0 flex items-center gap-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          res.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                          res.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                          res.status === 'COMPLETED' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {res.status}
                        </span>
                        {res.status === 'APPROVED' && (
                          <button className="text-sm text-emerald-600 hover:text-emerald-700 font-medium">Checkout</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: ENQUIRIES */}
          {activeTab === "enquiries" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <h2 className="text-lg font-semibold text-slate-800">My Product Enquiries</h2>
              </div>
              
              <div className="space-y-4">
                {MOCK_ENQUIRIES.map((enq) => (
                  <div key={enq.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-medium text-slate-800">Regarding: {enq.product}</p>
                      <span className="text-xs text-slate-500">{enq.date}</span>
                    </div>
                    {/* Fixed unescaped quotes here */}
                    <p className="text-sm text-slate-600 italic">&quot;{enq.message}&quot;</p>
                    <div className="mt-3 text-xs font-medium text-emerald-600">
                      Status: {enq.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: SETTINGS (Danger Zone) */}
          {activeTab === "settings" && (
            <div className="space-y-8">
              <div>
                <h2 className="text-lg font-semibold text-slate-800 border-b border-slate-200 pb-2 mb-4">Profile Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-md">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Full Name</label>
                    <input type="text" disabled value="John Doe" className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md text-slate-700 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Email Address</label>
                    <input type="email" disabled value="john@example.com" className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md text-slate-700 text-sm" />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h2 className="text-lg font-semibold text-red-600 mb-2">Danger Zone</h2>
                <p className="text-sm text-slate-600 mb-4">Once you delete your account, there is no going back. All reservations and enquiries will be permanently removed.</p>
                <button className="bg-white border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-medium py-2 px-4 rounded-md transition-colors text-sm">
                  Delete Account
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}