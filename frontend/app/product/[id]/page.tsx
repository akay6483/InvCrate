"use client";

import { useState } from "react";
import { useProductDetail } from "@/hooks/useApi";
import { useCreateReservation } from "@/hooks/useReservations";
import { useMyProductEnquiries, useSubmitEnquiry } from "@/hooks/useEnquiries";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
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
  if (!product) return <div className="text-center py-20 text-muted-foreground">Product not found.</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-16 pb-20">
      <div className="grid md:grid-cols-2 gap-12 bg-card text-card-foreground p-8 rounded-3xl border border-border shadow-sm">
        <div className="aspect-square bg-muted/50 rounded-2xl flex items-center justify-center border border-border group overflow-hidden">
          <Package className="w-24 h-24 text-muted group-hover:scale-110 transition-transform duration-300" />
        </div>
        
        <div className="flex flex-col justify-between py-2 space-y-8">
          <div className="space-y-6">
            <div className="space-y-3">
              <Badge variant="outline" className="uppercase tracking-widest text-[10px] font-bold py-1 px-3 border-primary/20 text-primary">
                {product.category_name}
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight text-foreground leading-[1.1]">{product.name}</h1>
              <p className="text-xs font-mono text-muted-foreground bg-muted inline-block px-2 py-1 rounded">SKU: {product.sku}</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-foreground">${product.price}</span>
                <span className="text-sm text-muted-foreground line-through decoration-muted-foreground/30">$ {Math.round(product.price * 1.2)}</span>
              </div>
              
              <p className="text-muted-foreground leading-relaxed text-lg max-w-md">
                {product.description || "High-performance electronics engineered for precision and reliability."}
              </p>

              <div className="flex items-center gap-2">
                {product.availability === 'in_stock' && (
                  <Badge className="bg-primary text-primary-foreground hover:bg-primary/90">In Stock</Badge>
                )}
                {product.availability === 'low_stock' && (
                  <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
                    Only {product.available_qty} units left
                  </Badge>
                )}
                {product.availability === 'out_of_stock' && (
                  <Badge variant="destructive">Out of Stock</Badge>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6 pt-8 border-t border-border">
            {role !== 'admin' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between bg-muted/30 p-4 rounded-2xl border border-border">
                  <span className="text-sm font-bold text-foreground">Select Quantity</span>
                  <div className="flex items-center gap-3 bg-card p-1 rounded-xl border border-border shadow-sm">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 rounded-lg" 
                      onClick={() => setQtyToReserve(Math.max(1, qtyToReserve - 1))}
                      disabled={qtyToReserve <= 1}
                    >
                      <Minus className="h-4 h-4" />
                    </Button>
                    <span className="w-8 text-center font-bold text-foreground">{qtyToReserve}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 rounded-lg" 
                      onClick={() => setQtyToReserve(Math.min(product.available_qty, qtyToReserve + 1))}
                      disabled={qtyToReserve >= product.available_qty || product.availability === 'out_of_stock'}
                    >
                      <Plus className="h-4 h-4" />
                    </Button>
                  </div>
                </div>

                {errorMsg && <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20">{errorMsg}</p>}

                <Button
                  onClick={handleReserve}
                  disabled={product.availability === 'out_of_stock' || reserveMutation.isPending}
                  className="w-full h-14 text-lg font-bold rounded-2xl shadow-lg transition-all active:scale-[0.98] bg-primary text-primary-foreground"
                  size="lg"
                >
                  <ShoppingCart className="w-5 h-5 mr-3" />
                  {reserveMutation.isPending ? "Processing..." : !isLoggedIn ? "Login to Reserve" : product.availability === 'out_of_stock' ? "Currently Unavailable" : "Reserve Now"}
                </Button>
              </div>
            )}
            
            <div className="flex items-center justify-center gap-6 text-[10px] text-muted-foreground font-black uppercase tracking-widest">
              <div className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-primary" /> Secure Transaction</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-5 gap-16 border-t border-border pt-16">
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Questions & Support</h2>
          <p className="text-muted-foreground leading-relaxed">
            Need more technical specs or availability info? Submit an enquiry and our team will get back to you within 24 hours.
          </p>
        </div>

        <div className="md:col-span-3 space-y-10">
          {isLoggedIn && role !== 'admin' ? (
            <div className="space-y-10">
              <form onSubmit={handleEnquirySubmit} className="space-y-4 bg-muted/20 p-8 rounded-3xl border-2 border-dashed border-border/60">
                <Textarea 
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                  className="bg-card rounded-2xl min-h-[140px] border-border focus-visible:ring-primary"
                  placeholder="Ask about warranty, compatibility, or bulk pricing..."
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">{enquiryMsg.length} / 2000 chars</span>
                  <Button type="submit" disabled={enquiryMsg.trim().length < 10 || submitEnquiry.isPending}>
                    {submitEnquiry.isPending ? 'Sending...' : 'Post Enquiry'}
                  </Button>
                </div>
                {enquiryToast && <p className="text-sm text-primary font-bold">{enquiryToast}</p>}
              </form>

              {myEnquiries && myEnquiries.length > 0 && (
                <div className="space-y-6 pt-6">
                  <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary" /> Your Conversations
                  </h3>
                  {myEnquiries.map(enq => (
                    <Card key={enq.id} className="rounded-2xl border-border/40 shadow-sm bg-card">
                      <CardContent className="pt-6 space-y-4">
                        <div className="flex justify-between items-center">
                           <Badge variant="secondary" className="capitalize text-[10px] font-bold">{enq.status}</Badge>
                           <span className="text-[10px] text-muted-foreground font-medium">{new Date(enq.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="text-foreground text-sm italic">&quot;{enq.message}&quot;</p>
                        {enq.admin_reply && (
                          <div className="p-5 bg-primary/5 rounded-2xl border border-primary/10">
                            <span className="text-[10px] font-black text-primary uppercase tracking-wider block mb-2">Support Team Response</span>
                            <p className="text-foreground text-sm leading-relaxed">{enq.admin_reply}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          ) : !isLoggedIn ? (
             <div className="text-center py-16 text-muted-foreground bg-muted/30 rounded-3xl border-2 border-dashed border-border">
               Please <Button variant="link" className="p-0 h-auto font-bold text-primary" onClick={() => router.push('/login')}>log in</Button> to submit a technical enquiry.
             </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
