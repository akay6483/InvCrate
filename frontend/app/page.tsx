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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-3xl font-bold text-slate-900">Product Catalog</h1>
        <input 
          type="search" 
          placeholder="Search products..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:w-72 px-4 py-2 rounded-md border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button 
          onClick={() => setSelectedCategory(undefined)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!selectedCategory ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
        >
          All
        </button>
        {categories?.map((cat) => (
          <button 
            key={cat.id}
            onClick={() => setSelectedCategory(cat.slug)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat.slug ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
          >
            {cat.name} ({cat.product_count})
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map(i => <div key={i} className="bg-slate-200 h-80 rounded-xl"></div>)}
        </div>
      ) : isError ? (
        <div className="text-center py-12 text-red-600">Failed to load products. Ensure the backend is running.</div>
      ) : products?.length === 0 ? (
        <div className="text-center py-12 text-slate-500">No products found matching your criteria.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products?.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
