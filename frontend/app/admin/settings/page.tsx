"use client";

import { useState, useEffect } from "react";
import { useShopSettings, useUpdateSettings, useUploadLogo, ShopSettings } from "@/hooks/useDashboardSettings";

const inputClass = "h-9 w-full rounded-none border border-border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary";
const labelClass = "mb-1 block text-[10px] font-bold uppercase tracking-widest text-muted-foreground";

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

  if (isLoading) return <div className="p-8 text-xs font-bold uppercase tracking-widest text-muted-foreground">Loading settings...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="border-b border-border pb-6">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Admin</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">Shop Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage public details and global configurations.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
            <div className="bg-card border border-border p-6 rounded-none shadow-sm space-y-4">
                <h2 className="border-b border-border pb-2 text-sm font-bold text-foreground">General Information</h2>
                <div>
                    <label className={labelClass}>Shop Name</label>
                    <input name="shop_name" value={formData.shop_name || ""} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                    <label className={labelClass}>Tagline</label>
                    <input name="tagline" value={formData.tagline || ""} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                    <label className={labelClass}>Contact Email</label>
                    <input type="email" name="contact_email" value={formData.contact_email || ""} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                    <label className={labelClass}>Reservation Expiry (Hours)</label>
                    <input type="number" name="reservation_expiry_hours" value={formData.reservation_expiry_hours || 48} onChange={handleChange} className={inputClass} />
                </div>
                <button onClick={handleSave} disabled={updateMutation.isPending} className="h-9 rounded-none bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                    {updateMutation.isPending ? "Saving..." : "Save Settings"}
                </button>
            </div>
        </div>

        <div className="space-y-6">
            <div className="bg-card border border-border p-6 rounded-none shadow-sm space-y-4">
                <h2 className="border-b border-border pb-2 text-sm font-bold text-foreground">Brand Logo</h2>
                {settings?.logo_url ? (
                    /* Suppressed next/image warning */
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={settings.logo_url} alt="Shop Logo" className="w-full h-32 object-contain bg-background border border-border rounded-none p-2" />
                ) : (
                    <div className="w-full h-32 bg-muted/40 border border-dashed border-border rounded-none flex items-center justify-center text-xs text-muted-foreground">No logo uploaded</div>
                )}
                
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full rounded-none border border-border bg-background p-2 text-sm text-foreground file:mr-3 file:h-8 file:rounded-none file:border-0 file:bg-muted file:px-3 file:text-xs file:font-bold file:text-foreground" />
                <button onClick={handleUpload} disabled={!file || uploadMutation.isPending} className="h-9 w-full rounded-none bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                    {uploadMutation.isPending ? "Uploading..." : "Upload Logo"}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}
