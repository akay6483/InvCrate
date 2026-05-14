import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface AdminReservation {
  id: string;
  status: 'pending' | 'approved' | 'completed' | 'cancelled' | 'rejected' | 'expired';
  quantity: number;
  expires_at: string | null;
  created_at: string;
  product: {
    id: string;
    sku: string;
    name: string;
    price: number;
  };
  customer: {
    id: string;
    email: string;
    full_name: string | null;
  };
  product_total_stock: number;
  product_reserved_qty: number;
  product_available_qty: number;
}

export const useAdminReservations = (statusFilter?: string) => {
  return useQuery<AdminReservation[]>({
    queryKey: ["admin", "reservations", statusFilter],
    queryFn: async () => {
      const url = statusFilter && statusFilter !== 'all' 
        ? `/api/v1/admin/reservations?status=${statusFilter}` 
        : "/api/v1/admin/reservations";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch reservations");
      return res.json();
    }
  });
};

export const useReservationAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string, action: string }) => {
      const res = await fetch(`/api/v1/admin/reservations/${id}/${action}`, { method: "POST" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Failed to ${action} reservation`);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "reservations"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    }
  });
};