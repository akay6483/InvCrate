"use client";

import Link from "next/link";
import { useState } from "react";

// Mock Data matching the Catalog
const MOCK_INVENTORY = [
  { id: "PRD-001", sku: "MOB-SAM-054", name: "Samsung A54", category: "Phones", price: 22000, stock: 8, status: "Active" },
  { id: "PRD-002", sku: "LAP-HP-015", name: "HP Pavilion 15", category: "Laptops", price: 55500, stock: 2, status: "Low Stock" },
  { id: "PRD-003", sku: "AUD-SNY-104", name: "Sony WH-1000XM4", category: "Audio", price: 18900, stock: 5, status: "Active" },
  { id: "PRD-004", sku: "WEA-MI-008", name: "Mi Smart Band 8", category: "Wearables", price: 3499, stock: 0, status: "Out of Stock" },
  { id: "PRD-005", sku: "ACC-ANK-065", name: "Anker 65W GaN", category: "Accessories", price: 2299, stock: 1, status: "Low Stock" },
];

export default function AdminInventory() {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your product catalog, pricing, and stock levels.</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <Link href="/admin/dashboard" className="px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 text-center">
            Back to Dashboard
          </Link>
          <button className="px-4 py-2 bg-emerald-600 rounded-md text-sm font-medium text-white hover:bg-emerald-700 text-center flex-1 sm:flex-none">
            + Add Product
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-t-xl border border-slate-200 border-b-0 flex justify-between items-center">
        <input
          type="text"
          placeholder="Search by SKU or Name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-sm px-4 py-2 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
        />
        <div className="hidden sm:flex gap-2">
          <button className="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200">Filter</button>
          <button className="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200">Export</button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-b-xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <th className="px-6 py-4 font-semibold">Product Name</th>
              <th className="px-6 py-4 font-semibold">SKU</th>
              <th className="px-6 py-4 font-semibold">Category</th>
              <th className="px-6 py-4 font-semibold text-right">Price (₹)</th>
              <th className="px-6 py-4 font-semibold text-right">Stock</th>
              <th className="px-6 py-4 font-semibold text-center">Status</th>
              <th className="px-6 py-4 font-semibold text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-slate-200">
            {MOCK_INVENTORY.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-900">{item.name}</td>
                <td className="px-6 py-4 text-slate-500 font-mono text-xs">{item.sku}</td>
                <td className="px-6 py-4 text-slate-600">{item.category}</td>
                <td className="px-6 py-4 text-slate-900 text-right">{item.price.toLocaleString('en-IN')}</td>
                <td className="px-6 py-4 text-slate-900 text-right font-medium">{item.stock}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    item.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                    item.status === 'Low Stock' ? 'bg-amber-100 text-amber-700' :
                    'bg-rose-100 text-rose-700'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-center">
                  <button className="text-emerald-600 hover:text-emerald-800 font-medium text-xs uppercase tracking-wider">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}