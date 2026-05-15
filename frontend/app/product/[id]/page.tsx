"use client";

import { useState, type CSSProperties } from "react";
import { useProductDetail } from "@/hooks/useApi";
import type { AvailabilityStatus } from "@/hooks/useApi";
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

type AvailabilityStyle = CSSProperties & {
  "--availability-bg": string;
  "--availability-fg": string;
  "--availability-border": string;
  "--availability-dot": string;
};

const availabilityStyles: Record<AvailabilityStatus, AvailabilityStyle> = {
  in_stock: {
    "--availability-bg": "142 72% 94%",
    "--availability-fg": "142 76% 24%",
    "--availability-border": "142 45% 78%",
    "--availability-dot": "142 72% 36%",
  },
  low_stock: {
    "--availability-bg": "45 96% 92%",
    "--availability-fg": "32 95% 28%",
    "--availability-border": "43 74% 70%",
    "--availability-dot": "38 92% 45%",
  },
  out_of_stock: {
    "--availability-bg": "0 86% 95%",
    "--availability-fg": "0 72% 35%",
    "--availability-border": "0 72% 78%",
    "--availability-dot": "0 72% 51%",
  },
};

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

  if (isLoading) return <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-none border border-border bg-card" />;
  if (!product) return <div className="text-center py-20 text-muted-foreground font-bold uppercase tracking-widest text-xs">Product not found.</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-16 pb-20">
      <div className="grid gap-8 rounded-none border border-border bg-card p-6 text-card-foreground shadow-sm md:grid-cols-2 md:p-8">
        <div className="group flex aspect-square items-center justify-center overflow-hidden rounded-none border border-border bg-muted">
          <Package className="h-24 w-24 text-muted-foreground transition-transform duration-300 group-hover:scale-105" strokeWidth={1.5} />
        </div>
        
        <div className="flex flex-col justify-between py-2 space-y-8">
          <div className="space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center rounded-none border border-border bg-muted px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                {product.category_name}
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{product.name}</h1>
              <p className="inline-block rounded-none bg-muted px-2 py-1 font-mono text-xs font-bold text-muted-foreground">SKU: {product.sku}</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-black text-foreground md:text-4xl">₹{Number(product.price).toLocaleString('en-IN')}</span>
                <span className="font-mono text-sm font-medium text-muted-foreground line-through decoration-muted-foreground/30">₹{Number(Math.round(product.price * 1.2)).toLocaleString('en-IN')}</span>
              </div>
              
              <p className="max-w-md text-sm font-medium leading-relaxed text-muted-foreground md:text-base">
                {product.description || "High-performance electronics engineered for precision and reliability."}
              </p>

              <div className="flex items-center gap-2 pt-2">
                {product.availability === 'in_stock' && (
                  <span
                    style={availabilityStyles.in_stock}
                    className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium uppercase tracking-wide [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
                  >
                    <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]" /> In Stock
                  </span>
                )}
                {product.availability === 'low_stock' && (
                  <span
                    style={availabilityStyles.low_stock}
                    className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium uppercase tracking-wide [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
                  >
                    <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]" /> Low Stock — Only {product.available_qty} left!
                  </span>
                )}
                {product.availability === 'out_of_stock' && (
                  <span
                    style={availabilityStyles.out_of_stock}
                    className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium uppercase tracking-wide [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
                  >
                    <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]" /> Out of Stock
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-8 border-t border-border">
            {role !== 'admin' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between rounded-none border border-border bg-muted/30 p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-foreground">Select Quantity</span>
                  <div className="flex items-center gap-3 rounded-none border border-border bg-card p-1 shadow-sm">
                    <button
                      className="flex h-9 w-9 items-center justify-center rounded-none text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                      onClick={() => setQtyToReserve(Math.max(1, qtyToReserve - 1))}
                      disabled={qtyToReserve <= 1}
                    >
                      <Minus className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                    <span className="w-8 text-center font-mono font-black text-foreground">{qtyToReserve}</span>
                    <button
                      className="flex h-9 w-9 items-center justify-center rounded-none text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                      onClick={() => setQtyToReserve(Math.min(product.available_qty, qtyToReserve + 1))}
                      disabled={qtyToReserve >= product.available_qty || product.availability === 'out_of_stock'}
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                {errorMsg && <p className="rounded-none border border-destructive/20 bg-destructive/10 p-4 text-sm font-bold text-destructive">{errorMsg}</p>}

                <button
                  onClick={handleReserve}
                  disabled={product.availability === 'out_of_stock' || reserveMutation.isPending}
                  className="flex h-14 w-full items-center justify-center gap-3 rounded-none border border-primary bg-primary text-sm font-black uppercase tracking-wide text-primary-foreground shadow-sm transition-colors hover:opacity-95 disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
                >
                  <ShoppingCart className="h-5 w-5" strokeWidth={1.5} />
                  {reserveMutation.isPending ? "Processing..." : !isLoggedIn ? "Login to Reserve" : product.availability === 'out_of_stock' ? "Currently Unavailable" : "Reserve Now"}
                </button>
              </div>
            )}
            
            <div className="flex items-center justify-center gap-6 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <div className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} /> Secure Transaction</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-5 gap-16 border-t border-border pt-16">
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Questions & Support</h2>
          <p className="text-muted-foreground leading-relaxed font-medium">
            Need more technical specs or availability info? Submit an enquiry and our team will get back to you within 24 hours.
          </p>
        </div>

        <div className="md:col-span-3 space-y-10">
          {isLoggedIn && role !== 'admin' ? (
            <div className="space-y-10">
              <form onSubmit={handleEnquirySubmit} className="space-y-4 rounded-none border border-border bg-card p-6">
                <textarea 
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                  className="min-h-[140px] w-full rounded-none border border-border bg-background p-4 text-sm font-medium text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  placeholder="Ask about warranty, compatibility, or bulk pricing..."
                />
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase tracking-wide text-muted-foreground">{enquiryMsg.length} / 2000 chars</span>
                  <button 
                    type="submit" 
                    disabled={enquiryMsg.trim().length < 10 || submitEnquiry.isPending}
                    className="rounded-none border border-primary bg-primary px-3 py-2 text-xs font-black uppercase tracking-wide text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                  >
                    {submitEnquiry.isPending ? 'Sending...' : 'Post Enquiry'}
                  </button>
                </div>
                {enquiryToast && <p className="text-sm text-primary font-black uppercase tracking-widest">{enquiryToast}</p>}
              </form>

              {myEnquiries && myEnquiries.length > 0 && (
                <div className="space-y-6 pt-6">
                  <h3 className="text-lg font-extrabold text-foreground flex items-center gap-2 uppercase tracking-tight">
                    <MessageSquare className="h-5 w-5 text-primary" strokeWidth={1.5} /> Your Conversations
                  </h3>
                  {myEnquiries.map(enq => (
                    <div key={enq.id} className="space-y-4 rounded-none border border-border bg-card p-5 shadow-sm">
                      <div className="flex justify-between items-center">
                         <span className="rounded-none border border-border bg-muted px-2 py-1 text-xs font-black uppercase text-muted-foreground">{enq.status}</span>
                         <span className="font-mono text-xs font-bold uppercase tracking-wide text-muted-foreground">{new Date(enq.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-foreground text-sm font-medium italic">&quot;{enq.message}&quot;</p>
                      {enq.admin_reply && (
                        <div className="rounded-none border border-border bg-muted/40 p-4">
                          <span className="mb-2 block text-xs font-black uppercase tracking-wide text-primary">Support Team Response</span>
                          <p className="text-foreground text-sm leading-relaxed font-medium">{enq.admin_reply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : !isLoggedIn ? (
             <div className="rounded-none border border-border bg-card px-8 py-16 text-center text-xs font-bold uppercase tracking-wide text-muted-foreground">
               Please <button className="text-primary hover:underline font-black" onClick={() => router.push('/login')}>log in</button> to submit a technical enquiry.
             </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
