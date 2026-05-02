import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface Reservation {
  id: string;
  product_id: string;
  product_name: string;
  product_image_url: string | null;
  price: number;
  quantity: number;
  status: 'pending' | 'approved' | 'cancelled' | 'completed';
  expires_at: string | null;
  created_at: string;
}

export const useMyReservations = () => {
  return useQuery<Reservation[]>({
    queryKey: ['reservations', 'my'],
    queryFn: async () => {
      const res = await fetch('/api/reservations');
      if (!res.ok) throw new Error('Failed to fetch reservations');
      return res.json();
    },
  });
};

export const useCreateReservation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: { product_id: string; quantity: number }) => {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to reserve product');
      }
      return res.json();
    },
    onSuccess: () => {
      // Invalidate queries to instantly refresh the UI stock levels
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'my'] });
    },
  });
};

export const useCancelReservation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reservationId: string) => {
      const res = await fetch(`/api/reservations/${reservationId}/cancel`, {
        method: 'PATCH',
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Failed to cancel reservation');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'my'] });
    },
  });
};
