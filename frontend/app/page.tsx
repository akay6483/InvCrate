"use client";

import { useState, useEffect } from "react";
import { useProducts, useCategories } from "@/hooks/useApi";
import ProductCard from "@/components/ProductCard";

export default function CatalogPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

  const { data: categories } = useCategories();
  const { data: products, isLoading, isError } = useProducts(selectedCategory, debouncedSearch);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <h1 className="text-3xl font-bold text-foreground">Product Catalog</h1>
        <input 
          type="search" 
          placeholder="Search products..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-none border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 md:w-72"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button 
          onClick={() => setSelectedCategory(undefined)}
          className={`rounded-none px-3 py-2 text-sm font-medium transition-colors ${!selectedCategory ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
        >
          All
        </button>
        {categories?.map((cat) => (
          <button 
            key={cat.id}
            onClick={() => setSelectedCategory(cat.slug)}
            className={`rounded-none px-3 py-2 text-sm font-medium transition-colors ${selectedCategory === cat.slug ? 'bg-primary text-primary-foreground' : 'border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
          >
            {cat.name} ({cat.product_count})
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid animate-pulse grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="overflow-hidden rounded-none border border-border bg-card shadow-sm">
              <div className="aspect-square bg-muted" />
              <div className="space-y-3 p-4">
                <div className="h-3 w-2/5 bg-muted" />
                <div className="h-4 w-4/5 bg-muted" />
                <div className="ml-auto h-5 w-1/3 bg-muted" />
                <div className="h-6 w-1/2 bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="border border-border bg-card py-12 text-center text-sm text-destructive">Failed to load products. Ensure the backend is running.</div>
      ) : products?.length === 0 ? (
        <div className="border border-border bg-card py-12 text-center text-sm text-muted-foreground">No products found</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products?.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
