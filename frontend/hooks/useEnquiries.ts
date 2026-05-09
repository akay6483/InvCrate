import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export type EnquiryStatus = 'unread' | 'read' | 'replied';

export interface ProductMini {
  id: string;
  name: string;
}

export interface Enquiry {
  id: string;
  product: ProductMini;
  message: string;
  status: EnquiryStatus;
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

export interface AdminEnquiry extends Enquiry {
  user: {
    id: string;
    email: string;
    full_name: string;
  };
}

export const useMyEnquiries = () => {
  return useQuery<Enquiry[]>({
    queryKey: ['enquiries', 'my'],
    queryFn: async () => {
      const res = await fetch('/api/enquiries/my');
      if (!res.ok) throw new Error('Failed to fetch enquiries');
      return res.json();
    },
  });
};

export const useMyProductEnquiries = (productId: string) => {
  return useQuery<Enquiry[]>({
    queryKey: ['enquiries', 'product', productId],
    queryFn: async () => {
      const res = await fetch(`/api/products/${productId}/enquiries/mine`);
      if (!res.ok) throw new Error('Failed to fetch product enquiries');
      return res.json();
    },
    enabled: !!productId,
  });
};

export const useSubmitEnquiry = (productId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (message: string) => {
      const res = await fetch(`/api/products/${productId}/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(res.status === 429 ? 'Too many submissions. Please wait a moment.' : error.detail || 'Failed to submit');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enquiries', 'product', productId] });
      queryClient.invalidateQueries({ queryKey: ['enquiries', 'my'] });
    },
  });
};

export const useAdminEnquiries = (status?: EnquiryStatus | '') => {
  return useQuery<AdminEnquiry[]>({
    queryKey: ['admin', 'enquiries', status],
    queryFn: async () => {
      const url = status ? `/api/admin/enquiries?status=${status}` : '/api/admin/enquiries';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch admin enquiries');
      return res.json();
    },
  });
};

export const useAdminUpdateEnquiry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { status?: EnquiryStatus; admin_reply?: string } }) => {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const err = await res.json();
          throw new Error(err.detail || 'Failed to update enquiry');
        } else {
          throw new Error(`Server Error: ${res.status} ${res.statusText}`);
        }
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
    },
  });
};