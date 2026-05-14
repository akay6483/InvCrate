"use client";

import { useState, useEffect } from "react";
import { useShopSettings, useUpdateSettings, useUploadLogo, ShopSettings } from "@/hooks/useDashboardSettings";

export default function ShopSettingsPage() {
  const { data: settings, isLoading } = useShopSettings();
  const updateMutation = useUpdateSettings();
  const uploadMutation = useUploadLogo();

  // Replaced 'any' with Partial<ShopSettings>
  const [formData, setFormData] = useState<Partial<ShopSettings>>({});
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (settings) setFormData(settings);
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
        await updateMutation.mutateAsync({
            shop_name: formData.shop_name,
            tagline: formData.tagline,
            contact_email: formData.contact_email,
            reservation_expiry_hours: Number(formData.reservation_expiry_hours) || 48
        });
        alert("Settings saved!");
    } catch (err) {
        console.error(err);
        alert("Failed to save.");
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    try {
        await uploadMutation.mutateAsync(file);
        setFile(null);
        alert("Logo uploaded!");
    } catch (err) {
        console.error(err);
        alert("Failed to upload.");
    }
  };

  if (isLoading) return <div className="p-8">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Shop Settings</h1>
        <p className="text-muted-foreground mt-1">Manage public details and global configurations.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
            <div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-4">
                <h2 className="font-bold border-b pb-2">General Information</h2>
                <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Shop Name</label>
                    <input name="shop_name" value={formData.shop_name || ""} onChange={handleChange} className="w-full border p-2 rounded bg-background" />
                </div>
                <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Tagline</label>
                    <input name="tagline" value={formData.tagline || ""} onChange={handleChange} className="w-full border p-2 rounded bg-background" />
                </div>
                <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Contact Email</label>
                    <input type="email" name="contact_email" value={formData.contact_email || ""} onChange={handleChange} className="w-full border p-2 rounded bg-background" />
                </div>
                <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Reservation Expiry (Hours)</label>
                    <input type="number" name="reservation_expiry_hours" value={formData.reservation_expiry_hours || 48} onChange={handleChange} className="w-full border p-2 rounded bg-background" />
                </div>
                <button onClick={handleSave} disabled={updateMutation.isPending} className="bg-primary text-primary-foreground font-bold px-4 py-2 rounded">
                    {updateMutation.isPending ? "Saving..." : "Save Settings"}
                </button>
            </div>
        </div>

        <div className="space-y-6">
            <div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-4">
                <h2 className="font-bold border-b pb-2">Brand Logo</h2>
                {settings?.logo_url ? (
                    /* Suppressed next/image warning */
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={settings.logo_url} alt="Shop Logo" className="w-full h-32 object-contain bg-slate-50 border rounded p-2" />
                ) : (
                    <div className="w-full h-32 bg-slate-100 border border-dashed rounded flex items-center justify-center text-xs text-muted-foreground">No logo uploaded</div>
                )}
                
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm w-full" />
                <button onClick={handleUpload} disabled={!file || uploadMutation.isPending} className="w-full bg-slate-800 text-white font-bold px-4 py-2 rounded disabled:opacity-50">
                    {uploadMutation.isPending ? "Uploading..." : "Upload Logo"}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}