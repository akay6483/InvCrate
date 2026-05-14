"use client";

import { useState, useRef, useEffect } from "react";
import { useAdminInventory, useStockHistory, useCreateStockMovement, InventoryItem } from "@/hooks/useInventory";
import { useAdminCategories, useCreateProduct, useUpdateProduct, useHideProduct } from "@/hooks/useAdminInventory";
import { AlertTriangle, ArrowUpRight, Plus, History as HistoryIcon, Package, Edit2, EyeOff, X } from "lucide-react";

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

  const adjDialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const createDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (adjustmentProduct) adjDialogRef.current?.showModal();
    else adjDialogRef.current?.close();
  }, [adjustmentProduct]);

  useEffect(() => {
    if (editingProduct) editDialogRef.current?.showModal();
    else editDialogRef.current?.close();
  }, [editingProduct]);

  useEffect(() => {
    if (showCreateModal) createDialogRef.current?.showModal();
    else createDialogRef.current?.close();
  }, [showCreateModal]);

  // Forms
  const [adjustmentForm, setAdjustmentForm] = useState({ type: 'stock_in', qty: '1', note: '' });
  
  const [createForm, setCreateForm] = useState({
    sku: "", name: "", price: "", total_stock: "0", category_id: ""
  });

  const [editForm, setEditForm] = useState({
    sku: "", name: "", price: "0", category_id: "", low_stock_threshold: "5"
  });

  const handleAdjustment = async () => {
    if (!adjustmentProduct) return;
    setErrorMsg("");
    
    try {
      await adjustStock.mutateAsync({
        product_id: adjustmentProduct.id,
        movement_type: adjustmentForm.type,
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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Inventory Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage physical stock levels and track the movement ledger.</p>
        </div>
        <div className="flex gap-3">
          <button 
            className={`flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-colors border ${showLowStock ? 'bg-destructive text-destructive-foreground border-destructive' : 'bg-background text-foreground border-border hover:bg-muted'}`}
            onClick={() => setShowLowStock(!showLowStock)}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            {showLowStock ? "Show All Items" : "Show Low Stock"}
          </button>
          <button 
            className="flex items-center px-4 py-2 rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus className="w-4 h-4 mr-2" /> Add New Product
          </button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm min-h-[600px] flex flex-col md:flex-row gap-6 p-2">
        <div className="w-full md:w-56 bg-muted/30 rounded-lg p-2 space-y-1">
          <button 
            onClick={() => setActiveTab("overview")} 
            className={`w-full text-left px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'overview' ? 'bg-card shadow-sm text-primary border border-border' : 'text-muted-foreground hover:bg-muted/50'}`}
          >
            <Package className="w-4 h-4" /> Stock Overview
          </button>
          <button 
            onClick={() => setActiveTab("history")} 
            className={`w-full text-left px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'history' ? 'bg-card shadow-sm text-primary border border-border' : 'text-muted-foreground hover:bg-muted/50'}`}
          >
            <HistoryIcon className="w-4 h-4" /> Movement History
          </button>
        </div>

        <div className="flex-1 p-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              {activeTab === "overview" ? (
                <tr>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Product</th>
                  <th className="p-4 font-bold text-orange-600 uppercase text-[10px] tracking-widest text-right">Reserved</th>
                  <th className="p-4 font-bold text-primary uppercase text-[10px] tracking-widest text-right">Available</th>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Status</th>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Actions</th>
                </tr>
              ) : (
                <tr>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Date</th>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Product</th>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest">Type</th>
                  <th className="p-4 font-bold text-muted-foreground uppercase text-[10px] tracking-widest text-right">Qty</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-border">
              {activeTab === "overview" ? (
                inventory?.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-4">
                      <p className="font-semibold text-foreground">{item.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                    </td>
                    <td className="p-4 text-right text-orange-500 font-bold">{item.reserved_qty}</td>
                    <td className="p-4 text-right text-primary font-black">{item.available_qty}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">
                        {item.availability.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                       <div className="flex justify-end gap-2">
                         <button 
                           className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors" 
                           onClick={() => setAdjustmentProduct(item)}
                           title="Adjust Stock"
                         >
                            <ArrowUpRight className="w-4 h-4" />
                         </button>
                         <button 
                           className="p-2 text-muted-foreground hover:bg-muted rounded-lg transition-colors" 
                           onClick={() => {
                              setEditingProduct(item);
                              setEditForm({ 
                                name: item.name, 
                                sku: item.sku, 
                                price: item.price?.toString() || "0", 
                                category_id: "", 
                                low_stock_threshold: item.low_stock_threshold?.toString() || "5" 
                              });
                           }}
                           title="Edit Product"
                         >
                            <Edit2 className="w-4 h-4" />
                         </button>
                         <button 
                           className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors" 
                           onClick={() => handleHide(item.id)}
                           title="Hide Product"
                         >
                            <EyeOff className="w-4 h-4" />
                         </button>
                       </div>
                    </td>
                  </tr>
                ))
              ) : (
                movements?.map((move) => (
                  <tr key={move.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-4 text-[10px] text-muted-foreground font-medium">{new Date(move.created_at).toLocaleString()}</td>
                    <td className="p-4 font-bold text-foreground">{move.product_name}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-muted text-muted-foreground border border-border">
                        {move.movement_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className={`p-4 text-right font-mono font-bold ${move.movement_type === 'stock_out' || move.movement_type === 'damaged' ? 'text-destructive' : 'text-primary'}`}>
                      {move.movement_type === 'stock_out' || move.movement_type === 'damaged' ? `-${move.quantity}` : `+${move.quantity}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: STOCK ADJUSTMENT */}
      <dialog 
        ref={adjDialogRef} 
        className="rounded-2xl border border-border shadow-2xl p-0 w-full max-w-md bg-card backdrop:backdrop-blur-sm"
        onClose={() => setAdjustmentProduct(null)}
      >
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-foreground">Update Inventory</h2>
            <button onClick={() => setAdjustmentProduct(null)} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Movement Type</label>
              <select 
                className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                value={adjustmentForm.type} 
                onChange={(e) => setAdjustmentForm({...adjustmentForm, type: e.target.value})}
              >
                <option value="stock_in">Stock In (Increases Stock)</option>
                <option value="stock_out">Stock Out (Decreases Stock)</option>
                <option value="damaged">Damaged (Decreases Stock)</option>
                <option value="adjustment">General Correction (Log Only)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Quantity</label>
              <input 
                type="number" 
                min="1" 
                className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                value={adjustmentForm.qty} 
                onChange={(e) => setAdjustmentForm({...adjustmentForm, qty: e.target.value})} 
                placeholder="Quantity (Must be > 0)" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Note</label>
              <input 
                className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                placeholder="Optional note..." 
                value={adjustmentForm.note} 
                onChange={(e) => setAdjustmentForm({...adjustmentForm, note: e.target.value})} 
              />
            </div>
            {errorMsg && <p className="text-xs text-destructive font-bold">{errorMsg}</p>}
          </div>
          <button 
            onClick={handleAdjustment} 
            className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-xl hover:opacity-90 transition-opacity"
          >
            Save Adjustment
          </button>
        </div>
      </dialog>
      
      {/* MODAL: EDIT PRODUCT */}
      <dialog 
        ref={editDialogRef} 
        className="rounded-2xl border border-border shadow-2xl p-0 w-full max-w-lg bg-card backdrop:backdrop-blur-sm"
        onClose={() => setEditingProduct(null)}
      >
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-foreground">Edit Product Metadata</h2>
            <button onClick={() => setEditingProduct(null)} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleEditSubmit} className="space-y-4">
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Product Name</label>
               <input 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 placeholder="Name" required value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} 
               />
             </div>
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">SKU</label>
               <input 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 placeholder="SKU" required value={editForm.sku} onChange={e => setEditForm({...editForm, sku: e.target.value})} 
               />
             </div>
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Category</label>
               <select 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 value={editForm.category_id} 
                 onChange={(e) => setEditForm({...editForm, category_id: e.target.value})}
               >
                 <option value="">Select Category</option>
                 {categories?.map((c: { id: string; name: string }) => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Price</label>
                  <input 
                    type="number" step="0.01" required 
                    className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Low Stock Threshold</label>
                  <input 
                    type="number" required 
                    className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.low_stock_threshold} onChange={e => setEditForm({...editForm, low_stock_threshold: e.target.value})} 
                  />
                </div>
             </div>
             {errorMsg && <p className="text-xs text-destructive font-bold">{errorMsg}</p>}
             <button type="submit" className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-xl hover:opacity-90 transition-opacity">
               Save Changes
             </button>
          </form>
        </div>
      </dialog>

      {/* MODAL: CREATE PRODUCT */}
      <dialog 
        ref={createDialogRef} 
        className="rounded-2xl border border-border shadow-2xl p-0 w-full max-w-lg bg-card backdrop:backdrop-blur-sm"
        onClose={() => setShowCreateModal(false)}
      >
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-foreground">New Product</h2>
            <button onClick={() => setShowCreateModal(false)} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleCreateSubmit} className="space-y-4">
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">SKU</label>
               <input 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 placeholder="SKU" required value={createForm.sku} onChange={e => setCreateForm({...createForm, sku: e.target.value})} 
               />
             </div>
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Product Name</label>
               <input 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 placeholder="Product Name" required value={createForm.name} onChange={e => setCreateForm({...createForm, name: e.target.value})} 
               />
             </div>
             <div className="space-y-2">
               <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Category</label>
               <select 
                 className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                 value={createForm.category_id} 
                 onChange={(e) => setCreateForm({...createForm, category_id: e.target.value})}
               >
                 <option value="">Select Category</option>
                 {categories?.map((c: { id: string; name: string }) => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Price</label>
                  <input 
                    type="number" step="0.01" required 
                    className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                    placeholder="Price" value={createForm.price} onChange={e => setCreateForm({...createForm, price: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Initial Stock</label>
                  <input 
                    type="number" required 
                    className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                    placeholder="Initial Stock" value={createForm.total_stock} onChange={e => setCreateForm({...createForm, total_stock: e.target.value})} 
                  />
                </div>
             </div>
             {errorMsg && <p className="text-xs text-destructive font-bold">{errorMsg}</p>}
             <button type="submit" className="w-full bg-primary text-primary-foreground font-bold py-3 rounded-xl hover:opacity-90 transition-opacity">
               Create Item
             </button>
          </form>
        </div>
      </dialog>
    </div>
  );
}
