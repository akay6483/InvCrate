"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { AvailabilityStatus, ProductListItem } from "@/hooks/useApi";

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

export default function ProductCard({ product }: { product: ProductListItem }) {
  const isOutOfStock = product.availability === 'out_of_stock';
  const isLowStock = product.availability === 'low_stock';

  return (
    <Link href={`/product/${product.id}`} className="group flex flex-col overflow-hidden rounded-none border border-border bg-card shadow-sm transition-colors hover:border-primary/40">
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-muted">
        {product.image_url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.image_url} alt={product.name} className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]" />
          </>
        ) : (
          <span className="text-4xl text-muted-foreground">□</span>
        )}
      </div>
      
      <div className="flex flex-grow flex-col p-4">
        <div className="mb-2 flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary">{product.category_name || product.brand || 'General'}</span>
          <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
        </div>
        
        <h3 className="mb-1 text-sm font-bold text-foreground">{product.name}</h3>
        <p className="mt-auto pt-4 text-right font-mono text-lg font-bold text-foreground">₹{Number(product.price).toLocaleString('en-IN')}</p>
        
        <div className="mt-4 border-t border-border pt-3">
          {isOutOfStock ? (
            <span
              style={availabilityStyles.out_of_stock}
              className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
            >
              <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]"></span> Out of Stock
            </span>
          ) : isLowStock ? (
            <span
              style={availabilityStyles.low_stock}
              className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
            >
              <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]"></span> Low Stock — Only {product.available_qty} left!
            </span>
          ) : (
            <span
              style={availabilityStyles.in_stock}
              className="inline-flex items-center gap-1.5 rounded-none border px-2 py-1 text-xs font-medium [background:hsl(var(--availability-bg))] [border-color:hsl(var(--availability-border))] [color:hsl(var(--availability-fg))]"
            >
              <span className="h-1.5 w-1.5 rounded-none [background:hsl(var(--availability-dot))]"></span> In Stock
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
