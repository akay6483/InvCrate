"use client";

import { useState } from "react";
import { useProductDetail } from "@/hooks/useApi";
import { useCreateReservation } from "@/hooks/useReservations";
import { useMyProductEnquiries, useSubmitEnquiry } from "@/hooks/useEnquiries";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { 
  Minus, 
  Plus, 
  MessageSquare, 
  ShieldCheck, 
  ShoppingCart,
  Package 
} from "lucide-react";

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
  const [qtyToReserve, setQtyToReserve] = useState(1);

  const handleReserve = async () => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }

    if (!product) return;

    setErrorMsg(null);
    try {
      await reserveMutation.mutateAsync({ 
        product_id: product.id, 
        quantity: qtyToReserve 
      });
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

  if (isLoading) return <div className="animate-pulse h-96 bg-muted rounded-2xl max-w-5xl mx-auto" />;
  if (!product) return <div className="text-center py-20 text-muted-foreground font-bold uppercase tracking-widest text-xs">Product not found.</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-16 pb-20">
      <div className="grid md:grid-cols-2 gap-12 bg-card text-card-foreground p-8 rounded-3xl border border-border shadow-sm">
        <div className="aspect-square bg-muted/50 rounded-2xl flex items-center justify-center border border-border group overflow-hidden shadow-inner">
          <Package className="w-24 h-24 text-muted group-hover:scale-110 transition-transform duration-300" />
        </div>
        
        <div className="flex flex-col justify-between py-2 space-y-8">
          <div className="space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-primary/20 text-primary bg-primary/5">
                {product.category_name}
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-foreground leading-[1.1]">{product.name}</h1>
              <p className="text-[10px] font-mono text-muted-foreground bg-muted inline-block px-2 py-1 rounded-md font-bold">SKU: {product.sku}</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-foreground">${product.price}</span>
                <span className="text-sm text-muted-foreground line-through decoration-muted-foreground/30 font-medium">$ {Math.round(product.price * 1.2)}</span>
              </div>
              
              <p className="text-muted-foreground leading-relaxed text-lg max-w-md font-medium">
                {product.description || "High-performance electronics engineered for precision and reliability."}
              </p>

              <div className="flex items-center gap-2 pt-2">
                {product.availability === 'in_stock' && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-primary text-primary-foreground shadow-sm">In Stock</span>
                )}
                {product.availability === 'low_stock' && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-orange-50 text-orange-600 border border-orange-200">
                    Only {product.available_qty} units left
                  </span>
                )}
                {product.availability === 'out_of_stock' && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-destructive text-destructive-foreground">Out of Stock</span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-8 border-t border-border">
            {role !== 'admin' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between bg-muted/30 p-4 rounded-2xl border border-border shadow-inner">
                  <span className="text-xs font-bold text-foreground uppercase tracking-widest">Select Quantity</span>
                  <div className="flex items-center gap-3 bg-card p-1 rounded-xl border border-border shadow-sm">
                    <button 
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30" 
                      onClick={() => setQtyToReserve(Math.max(1, qtyToReserve - 1))}
                      disabled={qtyToReserve <= 1}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-black text-foreground">{qtyToReserve}</span>
                    <button 
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30" 
                      onClick={() => setQtyToReserve(Math.min(product.available_qty, qtyToReserve + 1))}
                      disabled={qtyToReserve >= product.available_qty || product.availability === 'out_of_stock'}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {errorMsg && <p className="text-sm text-destructive bg-destructive/10 p-4 rounded-xl border border-destructive/20 font-bold">{errorMsg}</p>}

                <button
                  onClick={handleReserve}
                  disabled={product.availability === 'out_of_stock' || reserveMutation.isPending}
                  className="w-full h-16 text-lg font-black uppercase tracking-widest rounded-2xl shadow-xl transition-all active:scale-[0.98] bg-primary text-primary-foreground flex items-center justify-center gap-3 disabled:opacity-50 hover:opacity-95"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {reserveMutation.isPending ? "Processing..." : !isLoggedIn ? "Login to Reserve" : product.availability === 'out_of_stock' ? "Currently Unavailable" : "Reserve Now"}
                </button>
              </div>
            )}
            
            <div className="flex items-center justify-center gap-6 text-[10px] text-muted-foreground font-black uppercase tracking-widest opacity-60">
              <div className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-primary" /> Secure Transaction</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-5 gap-16 border-t border-border pt-16">
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground leading-tight">Questions & Support</h2>
          <p className="text-muted-foreground leading-relaxed font-medium">
            Need more technical specs or availability info? Submit an enquiry and our team will get back to you within 24 hours.
          </p>
        </div>

        <div className="md:col-span-3 space-y-10">
          {isLoggedIn && role !== 'admin' ? (
            <div className="space-y-10">
              <form onSubmit={handleEnquirySubmit} className="space-y-4 bg-muted/20 p-8 rounded-3xl border-2 border-dashed border-border/60">
                <textarea 
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                  className="w-full bg-card rounded-2xl min-h-[140px] border border-border p-4 text-sm focus:ring-2 focus:ring-primary outline-none text-foreground font-medium"
                  placeholder="Ask about warranty, compatibility, or bulk pricing..."
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{enquiryMsg.length} / 2000 chars</span>
                  <button 
                    type="submit" 
                    disabled={enquiryMsg.trim().length < 10 || submitEnquiry.isPending}
                    className="bg-primary text-primary-foreground px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-30 shadow-md"
                  >
                    {submitEnquiry.isPending ? 'Sending...' : 'Post Enquiry'}
                  </button>
                </div>
                {enquiryToast && <p className="text-sm text-primary font-black uppercase tracking-widest">{enquiryToast}</p>}
              </form>

              {myEnquiries && myEnquiries.length > 0 && (
                <div className="space-y-6 pt-6">
                  <h3 className="text-lg font-extrabold text-foreground flex items-center gap-2 uppercase tracking-tight">
                    <MessageSquare className="w-5 h-5 text-primary" /> Your Conversations
                  </h3>
                  {myEnquiries.map(enq => (
                    <div key={enq.id} className="rounded-2xl border border-border shadow-sm bg-card p-6 space-y-4">
                      <div className="flex justify-between items-center">
                         <span className="px-2 py-0.5 rounded-[4px] bg-muted text-muted-foreground text-[10px] font-black uppercase border border-border">{enq.status}</span>
                         <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{new Date(enq.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-foreground text-sm font-medium italic">&quot;{enq.message}&quot;</p>
                      {enq.admin_reply && (
                        <div className="p-5 bg-primary/5 rounded-2xl border border-primary/10 shadow-inner">
                          <span className="text-[10px] font-black text-primary uppercase tracking-widest block mb-2">Support Team Response</span>
                          <p className="text-foreground text-sm leading-relaxed font-medium">{enq.admin_reply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : !isLoggedIn ? (
             <div className="text-center py-16 text-muted-foreground bg-muted/30 rounded-3xl border-2 border-dashed border-border font-bold uppercase tracking-widest text-xs px-8">
               Please <button className="text-primary hover:underline font-black" onClick={() => router.push('/login')}>log in</button> to submit a technical enquiry.
             </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
