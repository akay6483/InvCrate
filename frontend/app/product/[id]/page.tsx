"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useProductDetail } from "@/hooks/useApi";

const enquirySchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters long."),
});
type EnquiryFormValues = z.infer<typeof enquirySchema>;

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const { data: product, isLoading, isError } = useProductDetail(params.id);
  
  const [isReserving, setIsReserving] = useState(false);
  const [reserveSuccess, setReserveSuccess] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
  });

  const handleReserve = () => {
    setIsReserving(true);
    setTimeout(() => { setIsReserving(false); setReserveSuccess(true); }, 1000); // Mocked until Slice 03
  };

  const onEnquirySubmit = async (data: EnquiryFormValues) => {
    console.log("Mock sending enquiry data:", data); // Uses the variable to satisfy ESLint
    await new Promise((resolve) => setTimeout(resolve, 800)); // Mocked until Slice 04
    setEnquirySuccess(true);
    reset();
  };

  if (isLoading) return <div className="p-8 text-center animate-pulse">Loading product details...</div>;
  if (isError || !product) return <div className="p-8 text-center text-red-600">Product not found (404).</div>;

  const isOutOfStock = product.availability === 'out_of_stock';
  const isLowStock = product.availability === 'low_stock';

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <nav className="text-sm text-slate-500 flex gap-2">
        <Link href="/" className="hover:text-emerald-600 transition-colors">Catalog</Link>
        <span>/</span>
        <span>{product.category_name || 'General'}</span>
        <span>/</span>
        <span className="text-slate-900 font-medium">{product.name}</span>
      </nav>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-1/2 bg-slate-100 flex items-center justify-center min-h-[400px] border-r border-slate-200 relative overflow-hidden">
          {product.image_url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.image_url} alt={product.name} className="object-cover w-full h-full" />
            </>
          ) : (
             <span className="text-9xl text-slate-300">📦</span>
          )}
        </div>

        <div className="w-full md:w-1/2 p-8 md:p-10 flex flex-col justify-center">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-emerald-600 tracking-wider uppercase">{product.brand}</p>
              <h1 className="text-3xl font-bold text-slate-900 mt-1">{product.name}</h1>
            </div>
            
            <p className="text-sm text-slate-500 font-mono">SKU: {product.sku}</p>
            <p className="text-3xl font-bold text-slate-900">₹{Number(product.price).toLocaleString('en-IN')}</p>

            <div className="flex items-center gap-3 py-2">
              {isOutOfStock ? (
                <span className="text-sm font-medium text-red-700 bg-red-50 px-3 py-1 rounded-full border border-red-200">Out of Stock</span>
              ) : isLowStock ? (
                <span className="text-sm font-medium text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                  Low Stock — Only {product.available_qty} left!
                </span>
              ) : (
                 <span className="text-sm font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  In Stock
                </span>
              )}
            </div>

            <p className="text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
              {product.description || "No description provided."}
            </p>

            <div className="pt-6">
              {reserveSuccess ? (
                <div className="w-full bg-emerald-50 text-emerald-700 font-medium py-3 px-4 rounded-md text-center border border-emerald-200">
                  🎉 Item Reserved Successfully!
                </div>
              ) : (
                <button 
                  onClick={handleReserve}
                  disabled={isReserving || isOutOfStock}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isReserving ? "Processing..." : isOutOfStock ? "Unavailable" : "Reserve Item"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm max-w-3xl">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Product Enquiry</h2>
        <p className="text-sm text-slate-600 mb-6">Have a question? Send a message to the store owner.</p>
        
        {enquirySuccess ? (
          <div className="p-4 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
            Thank you! Your enquiry has been sent to the admin team.
          </div>
        ) : (
          <form onSubmit={handleSubmit(onEnquirySubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Your Message</label>
              <textarea
                {...register("message")}
                rows={4}
                placeholder="e.g., Do you have this in black? When will it be restocked?"
                className="w-full px-4 py-2 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              ></textarea>
              {errors.message && <p className="text-red-500 text-xs mt-1">{errors.message.message}</p>}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-6 rounded-md transition-colors text-sm"
            >
              {isSubmitting ? "Sending..." : "Send Enquiry"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}