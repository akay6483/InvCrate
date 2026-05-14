"use client";

import { useShopSettings } from "@/hooks/useDashboardSettings";
import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";

export default function ContactPage() {
  const { data: settings, isLoading } = useShopSettings();

  if (isLoading) return <div className="max-w-4xl mx-auto p-8 text-muted-foreground">Loading shop details...</div>;
  if (!settings) return <div className="max-w-4xl mx-auto p-8 text-red-500">Failed to load shop details.</div>;

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-12">
      {/* Header Section */}
      <div className="flex flex-col items-center text-center space-y-4 border-b border-border pb-12">
        {settings.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={settings.logo_url} alt={settings.shop_name} className="h-24 w-auto object-contain rounded-xl shadow-sm border border-border bg-card p-2" />
        ) : (
          <div className="h-24 w-24 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center text-3xl font-black shadow-sm">
            {settings.shop_name.substring(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-4xl font-black tracking-tight">{settings.shop_name}</h1>
          {settings.tagline && <p className="text-lg text-muted-foreground mt-2 font-medium">{settings.tagline}</p>}
        </div>
      </div>

      {/* About & Info Grid */}
      <div className="grid md:grid-cols-2 gap-12">
        {settings.about && (
          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">About Us</h2>
            <p className="text-foreground leading-relaxed">{settings.about}</p>
          </div>
        )}

        <div className="space-y-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Contact & Location</h2>
          
          <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
            {settings.address && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm font-medium">{settings.address}</span>
              </div>
            )}
            {settings.phone && (
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm font-medium">{settings.phone}</span>
              </div>
            )}
            {settings.contact_email && (
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm font-medium">{settings.contact_email}</span>
              </div>
            )}
            {settings.opening_hours && (
              <div className="flex items-start gap-3 border-t border-border pt-4 mt-4">
                <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm font-medium whitespace-pre-line">{settings.opening_hours}</span>
              </div>
            )}
          </div>

          {settings.maps_url && (
            <a 
              href={settings.maps_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-slate-900 text-white px-4 py-3 rounded-lg font-bold hover:bg-slate-800 transition-colors"
            >
              Get Directions <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}