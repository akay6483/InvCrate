"use client";

import { useState } from "react";
import { useProductDetail } from "@/hooks/useApi";
import { useCreateReservation } from "@/hooks/useReservations";
import { useMyProductEnquiries, useSubmitEnquiry } from "@/hooks/useEnquiries";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { role, isLoggedIn } = useAuth();
  
  const { data: product, isLoading } = useProductDetail(params.id);
  const reserveMutation = useCreateReservation();
  
  const { data: myEnquiries } = useMyProductEnquiries(params.id);
  const submitEnquiry = useSubmitEnquiry(params.id);
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [enquiryToast, setEnquiryToast] = useState("");

  const handleReserve = async () => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    setErrorMsg(null);
    try {
      await reserveMutation.mutateAsync({ product_id: product?.id || '', quantity: 1 });
      router.push('/account');
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enquiryMsg.trim().length < 10) return;
    try {
      await submitEnquiry.mutateAsync(enquiryMsg);
      setEnquiryToast("Enquiry submitted successfully.");
      setEnquiryMsg("");
    } catch (err) {
      if (err instanceof Error) setEnquiryToast(err.message);
    }
  };

  if (isLoading) return <div className="animate-pulse h-96 bg-slate-200 rounded-xl max-w-4xl mx-auto"></div>;
  if (!product) return <div className="text-center py-12">Product not found.</div>;

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
      
      <div className="flex flex-col md:flex-row gap-8">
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

          <div className="inline-block">
            {product.availability === 'in_stock' && <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-sm font-medium">In Stock</span>}
            {product.availability === 'low_stock' && <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-sm font-medium">Hurry! Only {product.available_qty} left</span>}
            {product.availability === 'out_of_stock' && <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">Out of Stock</span>}
          </div>

          {errorMsg && <div className="p-3 bg-red-50 text-red-700 text-sm rounded-md border border-red-200">{errorMsg}</div>}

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

      <div className="mt-12 pt-8 border-t border-slate-200">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Product Enquiries</h2>
        
        {isLoggedIn && role !== 'admin' ? (
          myEnquiries && myEnquiries.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-600">Your Previous Enquiries</h3>
              {myEnquiries.map(enq => (
                <div key={enq.id} className="p-4 rounded-md border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full uppercase font-bold ${enq.status === 'unread' ? 'bg-slate-200 text-slate-700' : enq.status === 'read' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {enq.status}
                    </span>
                    <span className="text-xs text-slate-500">{new Date(enq.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-slate-800 text-sm whitespace-pre-wrap">{enq.message}</p>
                  {enq.admin_reply && (
                    <div className="mt-3 p-3 bg-white border border-emerald-100 rounded text-sm text-slate-700">
                      <span className="font-semibold text-emerald-700 block mb-1">Admin Reply:</span>
                      <p className="whitespace-pre-wrap">{enq.admin_reply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleEnquirySubmit} className="space-y-4 max-w-2xl">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Have a question?</label>
                <textarea 
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-emerald-500 min-h-[100px] focus:outline-none"
                  placeholder="Ask about warranty, compatibility, etc."
                  maxLength={2000}
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>Min 10 characters</span>
                  <span>{enquiryMsg.length}/2000</span>
                </div>
              </div>
              {enquiryToast && <p className={`text-sm ${enquiryToast.includes('success') ? 'text-emerald-600' : 'text-red-600'}`}>{enquiryToast}</p>}
              <button 
                type="submit" 
                disabled={enquiryMsg.trim().length < 10 || submitEnquiry.isPending}
                className="bg-slate-900 text-white px-4 py-2 rounded-md hover:bg-slate-800 disabled:opacity-50"
              >
                {submitEnquiry.isPending ? 'Submitting...' : 'Submit Enquiry'}
              </button>
            </form>
          )
        ) : !isLoggedIn ? (
          <p className="text-slate-600 text-sm">Please <button onClick={() => router.push('/login')} className="text-emerald-600 hover:underline font-semibold">log in</button> to ask a question.</p>
        ) : null}
      </div>

    </div>
  );
}
