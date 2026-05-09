import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  price: number; // Added to fix the build error
  total_stock: number;
  reserved_qty: number;
  available_qty: number;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock';
  low_stock_threshold: number;
  category_name: string;
}

export interface StockMovement {
  id: string;
  product_id: string;
  product_name: string;
  movement_type: 'stock_in' | 'stock_out' | 'adjustment' | 'damaged' | 'reserved' | 'cancelled';
  quantity: number;
  note: string | null;
  actor_email: string;
  created_at: string;
}

export const useAdminInventory = (lowStockOnly = false) => {
  return useQuery<InventoryItem[]>({
    queryKey: ['admin', 'inventory', { lowStockOnly }],
    queryFn: async () => {
      const url = lowStockOnly ? '/api/admin/inventory/low-stock' : '/api/admin/inventory';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch inventory');
      return res.json();
    },
  });
};

export const useStockHistory = (productId?: string) => {
  return useQuery<StockMovement[]>({
    queryKey: ['admin', 'stock-movements', productId],
    queryFn: async () => {
      const url = productId ? `/api/admin/inventory/movements?product_id=${productId}` : '/api/admin/inventory/movements';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch stock history');
      return res.json();
    },
  });
};

export const useCreateStockMovement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { product_id: string; movement_type: string; quantity: number; note?: string }) => {
      const res = await fetch('/api/admin/inventory/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to record stock movement');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['products'] }); // Refresh catalog availability
    },
  });
};