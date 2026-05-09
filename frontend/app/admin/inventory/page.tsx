"use client";

import { useState } from "react";
import { useAdminInventory, useStockHistory, useCreateStockMovement, InventoryItem } from "@/hooks/useInventory";
import { useAdminCategories, useCreateProduct, useUpdateProduct, useHideProduct } from "@/hooks/useAdminInventory";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, ArrowUpRight, Plus, History as HistoryIcon, Package, Edit2, EyeOff } from "lucide-react";

export default function AdminInventoryPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [showLowStock, setShowLowStock] = useState(false);
  
  const { data: inventory } = useAdminInventory(showLowStock);
  const { data: movements } = useStockHistory();
  const { data: categories } = useAdminCategories();
  
  const adjustStock = useCreateStockMovement();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const hideProduct = useHideProduct();

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [adjustmentProduct, setAdjustmentProduct] = useState<InventoryItem | null>(null);
  const [editingProduct, setEditingProduct] = useState<InventoryItem | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Forms
  const [adjustmentForm, setAdjustmentForm] = useState({ type: 'stock_in', qty: '1', note: '' });
  
  const [createForm, setCreateForm] = useState({
    sku: "", name: "", price: "", total_stock: "0", category_id: ""
  });

  const [editForm, setEditForm] = useState({
    sku: "", name: "", price: "0", category_id: "", low_stock_threshold: "5"
  });

  // STRICTLY API COMPLIANT ADJUSTMENT
  const handleAdjustment = async () => {
    if (!adjustmentProduct) return;
    setErrorMsg("");
    
    try {
      await adjustStock.mutateAsync({
        product_id: adjustmentProduct.id,
        movement_type: adjustmentForm.type,
        // Send EXACTLY what is in the box. No auto-signing, no math.
        quantity: parseInt(adjustmentForm.qty), 
        note: adjustmentForm.note
      });
      setAdjustmentProduct(null);
      setAdjustmentForm({ type: 'stock_in', qty: '1', note: '' });
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProduct.mutateAsync({
        ...createForm,
        price: parseFloat(createForm.price),
        total_stock: parseInt(createForm.total_stock),
        low_stock_threshold: 5,
      });
      setShowCreateModal(false);
      setCreateForm({ sku: "", name: "", price: "", total_stock: "0", category_id: "" });
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await updateProduct.mutateAsync({
        id: editingProduct.id,
        data: {
          name: editForm.name,
          sku: editForm.sku,
          price: parseFloat(editForm.price),
          category_id: editForm.category_id,
          low_stock_threshold: parseInt(editForm.low_stock_threshold)
        }
      });
      setEditingProduct(null);
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleHide = async (id: string) => {
    if (confirm("Hide this product from the public catalog?")) {
      await hideProduct.mutateAsync(id);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Inventory Management</h1>
          <p className="text-slate-500 text-sm mt-1">Manage physical stock levels and track the movement ledger.</p>
        </div>
        <div className="flex gap-3">
          <Button variant={showLowStock ? "destructive" : "outline"} onClick={() => setShowLowStock(!showLowStock)}>
            <AlertTriangle className="w-4 h-4 mr-2" />
            {showLowStock ? "Show All Items" : "Show Low Stock"}
          </Button>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add New Product
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm min-h-[600px] flex flex-col md:flex-row gap-6 p-2">
        <div className="w-full md:w-56 bg-muted/30 rounded-lg p-2 space-y-1">
          <button onClick={() => setActiveTab("overview")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 ${activeTab === 'overview' ? 'bg-card shadow-sm text-primary border border-border' : 'text-muted-foreground'}`}>
            <Package className="w-4 h-4" /> Stock Overview
          </button>
          <button onClick={() => setActiveTab("history")} className={`w-full text-left px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 ${activeTab === 'history' ? 'bg-card shadow-sm text-primary border border-border' : 'text-muted-foreground'}`}>
            <HistoryIcon className="w-4 h-4" /> Movement History
          </button>
        </div>

        <div className="flex-1 p-4 overflow-x-auto">
          {activeTab === "overview" ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right text-orange-600">Reserved</TableHead>
                  <TableHead className="text-right text-primary font-bold">Available</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-semibold text-foreground">{item.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                    </TableCell>
                    <TableCell className="text-right text-orange-500 font-medium">{item.reserved_qty}</TableCell>
                    <TableCell className="text-right text-primary font-bold">{item.available_qty}</TableCell>
                    <TableCell><Badge variant="outline" className="uppercase text-[10px]">{item.availability.replace('_', ' ')}</Badge></TableCell>
                    <TableCell className="text-right flex justify-end gap-1">
                       <Button variant="ghost" size="sm" className="text-primary h-8 px-2" onClick={() => setAdjustmentProduct(item)}>
                          <ArrowUpRight className="w-4 h-4 mr-1" /> Adjust
                       </Button>
                       <Button variant="ghost" size="sm" className="text-muted-foreground h-8 px-2" onClick={() => {
                          setEditingProduct(item);
                          setEditForm({ name: item.name, sku: item.sku, price: item.price?.toString() || "0", category_id: "", low_stock_threshold: item.low_stock_threshold?.toString() || "5" });
                       }}>
                          <Edit2 className="w-4 h-4" />
                       </Button>
                       <Button variant="ghost" size="sm" className="text-destructive h-8 px-2" onClick={() => handleHide(item.id)}>
                          <EyeOff className="w-4 h-4" />
                       </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements?.map((move) => (
                  <TableRow key={move.id}>
                    <TableCell className="text-[10px] text-muted-foreground">{new Date(move.created_at).toLocaleString()}</TableCell>
                    <TableCell className="font-medium text-foreground">{move.product_name}</TableCell>
                    <TableCell><Badge variant="secondary" className="uppercase text-[10px]">{move.movement_type.replace('_', ' ')}</Badge></TableCell>
                    <TableCell className={`text-right font-mono font-bold ${move.movement_type === 'stock_out' || move.movement_type === 'damaged' ? 'text-destructive' : 'text-primary'}`}>
                      {move.movement_type === 'stock_out' || move.movement_type === 'damaged' ? `-${move.quantity}` : `+${move.quantity}`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* MODAL: STRICTLY API-COMPLIANT STOCK ADJUSTMENT */}
      <Dialog open={!!adjustmentProduct} onOpenChange={() => setAdjustmentProduct(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Update Inventory</DialogTitle>
            <DialogDescription>Select movement type and enter quantity.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Select value={adjustmentForm.type} onValueChange={(val) => setAdjustmentForm({...adjustmentForm, type: val})}>
              <SelectTrigger><SelectValue placeholder="Select Reason" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="stock_in">Stock In (Increases Stock)</SelectItem>
                <SelectItem value="stock_out">Stock Out (Decreases Stock)</SelectItem>
                <SelectItem value="damaged">Damaged (Decreases Stock)</SelectItem>
                <SelectItem value="adjustment">General Correction (Log Only)</SelectItem>
              </SelectContent>
            </Select>
            <Input type="number" min="1" value={adjustmentForm.qty} onChange={(e) => setAdjustmentForm({...adjustmentForm, qty: e.target.value})} placeholder="Quantity (Must be > 0)" />
            <Input placeholder="Note..." value={adjustmentForm.note} onChange={(e) => setAdjustmentForm({...adjustmentForm, note: e.target.value})} />
            {errorMsg && <p className="text-xs text-destructive font-medium">{errorMsg}</p>}
          </div>
          <DialogFooter>
            <Button onClick={handleAdjustment} className="w-full bg-primary text-primary-foreground">Save Adjustment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* MODAL: EDIT PRODUCT METADATA */}
      <Dialog open={!!editingProduct} onOpenChange={() => setEditingProduct(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>Edit Product Metadata</DialogTitle></DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
             <Input placeholder="Name" required value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
             <Input placeholder="SKU" required value={editForm.sku} onChange={e => setEditForm({...editForm, sku: e.target.value})} />
             <Select value={editForm.category_id} onValueChange={(val) => setEditForm({...editForm, category_id: val})}>
                <SelectTrigger><SelectValue placeholder="Select Category" /></SelectTrigger>
                <SelectContent>
                  {categories?.map((c: { id: string; name: string }) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
             </Select>
             <div className="grid grid-cols-2 gap-4">
                <Input type="number" step="0.01" placeholder="Price" required value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} />
                <Input type="number" placeholder="Threshold" required value={editForm.low_stock_threshold} onChange={e => setEditForm({...editForm, low_stock_threshold: e.target.value})} />
             </div>
             {errorMsg && <p className="text-xs text-destructive font-medium">{errorMsg}</p>}
             <Button type="submit" className="w-full bg-primary text-primary-foreground">Save Changes</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL: CREATE PRODUCT */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>New Product</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-4">
             <Input placeholder="SKU" required value={createForm.sku} onChange={e => setCreateForm({...createForm, sku: e.target.value})} />
             <Input placeholder="Product Name" required value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})} />
             <Select value={createForm.category_id} onValueChange={(val) => setCreateForm({...createForm, category_id: val})}>
                <SelectTrigger><SelectValue placeholder="Select Category" /></SelectTrigger>
                <SelectContent>
                  {categories?.map((c: { id: string; name: string }) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
             </Select>
             <div className="grid grid-cols-2 gap-4">
                <Input type="number" step="0.01" placeholder="Price" required value={createForm.price} onChange={e => setCreateForm({...createForm, price: e.target.value})} />
                <Input type="number" placeholder="Initial Stock" required value={createForm.total_stock} onChange={e => setCreateForm({...createForm, total_stock: e.target.value})} />
             </div>
             {errorMsg && <p className="text-xs text-destructive font-medium">{errorMsg}</p>}
             <Button type="submit" className="w-full bg-primary text-primary-foreground">Create Item</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}