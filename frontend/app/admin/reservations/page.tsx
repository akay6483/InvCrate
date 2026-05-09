"use client";

import { useQuery } from "@tanstack/react-query";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Calendar, User, Package, Clock } from "lucide-react";

// Explicitly define the data shape to satisfy the linter
interface Reservation {
  id: string;
  user_email: string;
  product_name: string;
  quantity: number;
  status: string;
  created_at: string;
}

export default function AdminReservationsPage() {
  // Pass the interface to useQuery so it knows the data is an array of Reservations
  const { data: reservations, isLoading } = useQuery<Reservation[]>({
    queryKey: ["admin", "reservations"],
    queryFn: async () => {
      const res = await fetch("/api/admin/reservations");
      if (!res.ok) throw new Error("Failed to fetch reservations");
      return res.json();
    }
  });

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Reservation Logs</h1>
          <p className="text-slate-500 text-sm mt-1">Monitor active and historical customer stock locks.</p>
        </div>
      </div>

      <Card className="rounded-2xl border-border/40 shadow-sm">
        <CardHeader className="bg-slate-50/50 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" /> Active Reservations
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/30">
              <TableRow>
                <TableHead>Reservation Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="h-32 text-center animate-pulse">Loading logs...</TableCell></TableRow>
              ) : (
                /* Removed ': any' from the line below to clear the lint error */
                reservations?.map((res) => (
                  <TableRow key={res.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2 text-slate-500 text-xs">
                        <Calendar className="w-3 h-3" />
                        {new Date(res.created_at).toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        <span className="font-medium text-slate-900">{res.user_email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-slate-400" />
                        <span className="font-medium">{res.product_name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-orange-600">
                      {res.quantity}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[10px] bg-orange-50 text-orange-700 border-orange-200">
                        {res.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}