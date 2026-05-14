import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface DashboardMetrics {
  total_products: number;
  active_products: number;
  hidden_products: number;
  out_of_stock_count: number;
  low_stock_count: number;
  pending_reservations: number;
  approved_reservations: number;
  rejected_reservations: number;
  completed_reservations: number;
  unread_enquiries: number;
  recent_stock_movements: any[];
}

export interface ShopSettings {
  shop_name: string;
  tagline: string | null;
  about: string | null;
  address: string | null;
  phone: string | null;
  contact_email: string | null;
  opening_hours: string | null;
  maps_url: string | null;
  logo_url: string | null;
  reservation_expiry_hours: number;
}

export const useAdminDashboard = () => {
  return useQuery<DashboardMetrics>({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard");
      if (!res.ok) throw new Error("Failed to fetch dashboard metrics");
      return res.json();
    }
  });
};

export const useShopSettings = () => {
  return useQuery<ShopSettings>({
    queryKey: ["shop-settings"],
    queryFn: async () => {
      // Direct call to public backend or a specific BFF proxy if you prefer
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
      const res = await fetch(`${backendUrl}/api/v1/shop-settings`);
      if (!res.ok) throw new Error("Failed to fetch settings");
      return res.json();
    }
  });
};

export const useUpdateSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Partial<ShopSettings>) => {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates)
      });
      if (!res.ok) throw new Error("Failed to update settings");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["shop-settings"] })
  });
};

export const useUploadLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/settings/logo", {
        method: "POST",
        body: formData
      });
      if (!res.ok) throw new Error("Failed to upload logo");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["shop-settings"] })
  });
};