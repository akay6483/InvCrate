"use client";

import Link from "next/link";
import { ProductListItem } from "@/hooks/useApi";

export default function ProductCard({ product }: { product: ProductListItem }) {
  // Availability strategy
  const isOutOfStock = product.availability === 'out_of_stock';
  const isLowStock = product.availability === 'low_stock';

  return (
    <Link href={`/product/${product.id}`} className="group flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all">
      <div className="aspect-square bg-slate-100 flex items-center justify-center relative overflow-hidden">
        {product.image_url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.image_url} alt={product.name} className="object-cover w-full h-full group-hover:scale-105 transition-transform" />
          </>
        ) : (
          <span className="text-4xl text-slate-300">📦</span>
        )}
      </div>
      
      <div className="p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">{product.category_name || product.brand || 'General'}</span>
          <span className="text-xs text-slate-400 font-mono">{product.sku}</span>
        </div>
        
        <h3 className="font-bold text-slate-900 text-lg mb-1">{product.name}</h3>
        <p className="text-xl font-bold text-slate-900 mt-auto pt-4">₹{Number(product.price).toLocaleString('en-IN')}</p>
        
        <div className="mt-4 pt-4 border-t border-slate-100">
          {isOutOfStock ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Low Stock — Only {product.available_qty} left!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> In Stock
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}