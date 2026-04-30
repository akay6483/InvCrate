"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";

// 1. Strict Validation for the Enquiry Form (Rubric Requirement)
const enquirySchema = z.object({
  message: z.string().min(10, "Message must be at least 10 characters long."),
});

type EnquiryFormValues = z.infer<typeof enquirySchema>;

// Mock database lookup based on ID
const getMockProduct = (id: string) => ({
  id,
  name: "Sony WH-1000XM4 Wireless Headphones",
  brand: "Sony",
  sku: "AUD-SNY-1004",
  price: 18900,
  stock: 5,
  status: "in_stock",
  description: "Industry-leading noise canceling with Dual Noise Sensor technology. Next-level music with Edge-AI, co-developed with Sony Music Studios Tokyo. Up to 30-hour battery life with quick charging.",
  icon: "🎧",
});

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const product = getMockProduct(params.id);
  
  const [isReserving, setIsReserving] = useState(false);
  const [reserveSuccess, setReserveSuccess] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState(false);

  // Form handling
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
  });

  const handleReserve = () => {
    setIsReserving(true);
    // Simulate API call
    setTimeout(() => {
      setIsReserving(false);
      setReserveSuccess(true);
    }, 1000);
  };

  const onEnquirySubmit = async (data: EnquiryFormValues) => {
    console.log("Submitting Enquiry (Payload for XSS demo):", data.message);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 800));
    setEnquirySuccess(true);
    reset();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Breadcrumbs */}
      <nav className="text-sm text-slate-500 flex gap-2">
        <Link href="/" className="hover:text-emerald-600 transition-colors">Catalog</Link>
        <span>/</span>
        <span>Audio</span>
        <span>/</span>
        <span className="text-slate-900 font-medium">{product.name}</span>
      </nav>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row">
        
        {/* Left: Product Image Placeholder */}
        <div className="w-full md:w-1/2 bg-slate-100 flex items-center justify-center min-h-[400px] border-r border-slate-200">
          <span className="text-9xl">{product.icon}</span>
        </div>

        {/* Right: Product Details & Actions */}
        <div className="w-full md:w-1/2 p-8 md:p-10 flex flex-col justify-center">
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-semibold text-emerald-600 tracking-wider uppercase">{product.brand}</p>
                <h1 className="text-3xl font-bold text-slate-900 mt-1">{product.name}</h1>
              </div>
            </div>
            
            <p className="text-sm text-slate-500 font-mono">SKU: {product.sku}</p>
            <p className="text-3xl font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</p>

            {/* Availability Logic */}
            <div className="flex items-center gap-3 py-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-sm font-medium text-emerald-700">In Stock ({product.stock} available)</span>
            </div>

            <p className="text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
              {product.description}
            </p>

            {/* Reservation Action */}
            <div className="pt-6">
              {reserveSuccess ? (
                <div className="w-full bg-emerald-50 text-emerald-700 font-medium py-3 px-4 rounded-md text-center border border-emerald-200">
                  🎉 Item Reserved Successfully!
                </div>
              ) : (
                <button 
                  onClick={handleReserve}
                  disabled={isReserving || product.stock === 0}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm disabled:opacity-50"
                >
                  {isReserving ? "Processing..." : "Reserve Item"}
                </button>
              )}
              <p className="text-xs text-slate-500 text-center mt-3">
                Reserving an item holds it for 48 hours. No payment required until pickup.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Product Enquiry Form (The XSS Vector) */}
      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm max-w-3xl">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Product Enquiry</h2>
        <p className="text-sm text-slate-600 mb-6">Have a question about this specific product? Send a message to the store owner.</p>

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