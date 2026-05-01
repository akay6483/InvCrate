import { useQuery } from '@tanstack/react-query';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export type AvailabilityStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ShopSettings {
  shop_name: string;
  tagline: string | null;
  about: string | null;
  address: string | null;
  phone: string | null;
  contact_email: string | null;
  opening_hours: string | null;
  logo_url: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  product_count: number;
}

export interface ProductListItem {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  price: number;
  availability: AvailabilityStatus;
  image_url: string | null;
  category_name: string | null;
  low_stock_threshold: number;
  available_qty: number;
}

export interface ProductDetail extends ProductListItem {
  description: string | null;
  created_at: string;
  updated_at: string;
}

export const useShopSettings = () => {
  return useQuery<ShopSettings>({
    queryKey: ['shopSettings'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/shop-settings`);
      if (!res.ok) throw new Error('Failed to fetch settings');
      return res.json();
    },
    staleTime: 1000 * 60 * 60,
  });
};

export const useCategories = () => {
  return useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/categories`);
      if (!res.ok) throw new Error('Failed to fetch categories');
      return res.json();
    },
  });
};

export const useProducts = (categorySlug?: string, search?: string) => {
  return useQuery<ProductListItem[]>({
    queryKey: ['products', { categorySlug, search }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (categorySlug) params.append('category_slug', categorySlug);
      if (search) params.append('search', search);
      
      const res = await fetch(`${API_BASE}/products?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      return res.json();
    },
  });
};

export const useProductDetail = (id: string) => {
  return useQuery<ProductDetail>({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/products/${id}`);
      if (!res.ok) throw new Error('Failed to fetch product');
      return res.json();
    },
    enabled: !!id,
  });
};