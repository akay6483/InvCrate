"use client";

import { useState } from "react";
import { useProductDetail } from "@/hooks/useApi";
import { useCreateReservation } from "@/hooks/useReservations";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: product, isLoading } = useProductDetail(params.id);
  const { role, isLoggedIn } = useAuth();
  const reserveMutation = useCreateReservation();
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isLoading) return <div className="animate-pulse h-96 bg-slate-200 rounded-xl max-w-4xl mx-auto"></div>;
  if (!product) return <div className="text-center py-12">Product not found.</div>;

  const handleReserve = async () => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    setErrorMsg(null);
    try {
      await reserveMutation.mutateAsync({ product_id: product.id, quantity: 1 });
      router.push('/account'); // Redirect to dashboard on success
    } catch (err) {
      if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("An unexpected error occurred");
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-8">
      <div className="w-full md:w-1/2 h-80 bg-slate-100 rounded-lg flex items-center justify-center border border-slate-200">
        <span className="text-slate-400 text-4xl">📦</span>
      </div>
      
      <div className="w-full md:w-1/2 space-y-6">
        <div>
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">{product.category_name}</span>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">{product.name}</h1>
          <p className="text-slate-500 text-sm mt-1">SKU: {product.sku}</p>
        </div>

        <p className="text-2xl font-bold text-slate-900">${product.price}</p>
        <p className="text-slate-600">{product.description || "No description available."}</p>

        {/* Stock Status Badge */}
        <div className="inline-block">
          {product.availability === 'in_stock' && <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-sm font-medium">In Stock</span>}
          {product.availability === 'low_stock' && <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm font-medium">Hurry! Only {product.available_qty} left</span>}
          {product.availability === 'out_of_stock' && <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">Out of Stock</span>}
        </div>

        {errorMsg && <div className="p-3 bg-red-50 text-red-700 text-sm rounded-md border border-red-200">{errorMsg}</div>}

        {/* Action Button */}
        {role !== 'admin' && (
          <button
            onClick={handleReserve}
            disabled={product.availability === 'out_of_stock' || reserveMutation.isPending}
            className="w-full py-3 px-4 rounded-md font-medium transition-colors text-white disabled:opacity-50 disabled:cursor-not-allowed bg-emerald-600 hover:bg-emerald-700"
          >
            {reserveMutation.isPending ? "Processing..." : !isLoggedIn ? "Login to Reserve" : product.availability === 'out_of_stock' ? "Unavailable" : "Reserve Item"}
          </button>
        )}
      </div>
    </div>
  );
}
