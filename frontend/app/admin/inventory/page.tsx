"use client";

import { useState } from "react";
import { 
  useAdminProducts, useAdminCategories, useCreateProduct, 
  useUpdateProduct, useHideProduct, useCreateCategory, useUploadProductImage, AdminProduct 
} from "@/hooks/useAdminInventory";

export default function AdminInventoryPage() {
  const { data: products, isLoading: loadingProducts } = useAdminProducts();
  const { data: categories } = useAdminCategories();
  
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const hideProduct = useHideProduct();
  const createCategory = useCreateCategory();
  const uploadImage = useUploadProductImage();

  // Modals & State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [imageUploadId, setImageUploadId] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [formData, setFormData] = useState({
    sku: "", name: "", brand: "", description: "", price: "", category_id: "", 
    total_stock: "", low_stock_threshold: "5", status: "active"
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const resetForm = () => {
    setFormData({ sku: "", name: "", brand: "", description: "", price: "", category_id: "", total_stock: "", low_stock_threshold: "5", status: "active" });
    setErrorMsg("");
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      await createProduct.mutateAsync({
        ...formData,
        price: parseFloat(formData.price),
        total_stock: parseInt(formData.total_stock), // Allowed ONLY on create
        low_stock_threshold: parseInt(formData.low_stock_threshold),
      });
      setShowCreateModal(false);
      resetForm();
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setErrorMsg("");
    try {
      // Intentionally omitting total_stock and sku per the backend contract
      await updateProduct.mutateAsync({
        id: editingProduct.id,
        data: {
          name: formData.name,
          brand: formData.brand,
          description: formData.description,
          price: parseFloat(formData.price),
          category_id: formData.category_id,
          low_stock_threshold: parseInt(formData.low_stock_threshold),
          status: formData.status
        }
      });
      setEditingProduct(null);
      resetForm();
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      await createCategory.mutateAsync(newCatName);
      setNewCatName("");
    } catch (err) {
      if (err instanceof Error) alert(err.message);
    }
  };

  const handleHide = async (id: string) => {
    if (confirm("Are you sure you want to hide/remove this product from the catalog?")) {
      try {
        await hideProduct.mutateAsync(id);
      } catch (err) {
        if (err instanceof Error) alert(err.message);
      }
    }
  };

  const handleImageUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUploadId || !selectedFile) return;
    setErrorMsg("");
    try {
      await uploadImage.mutateAsync({ id: imageUploadId, file: selectedFile });
      setImageUploadId(null);
      setSelectedFile(null);
    } catch (err) {
      if (err instanceof Error) setErrorMsg(err.message);
    }
  };

  const openEditModal = (p: AdminProduct) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku, name: p.name, brand: p.brand || "", description: p.description || "",
      price: p.price.toString(), category_id: p.category_id, total_stock: "", // Left blank deliberately
      low_stock_threshold: p.low_stock_threshold.toString(), status: p.status
    });
  };

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
        <button onClick={() => { resetForm(); setShowCreateModal(true); }} className="bg-emerald-600 text-white px-4 py-2 rounded-md font-medium hover:bg-emerald-700">
          + Add New Product
        </button>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loadingProducts ? <div className="p-8 text-center text-slate-500">Loading products...</div> : (
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-4 font-medium">Image</th>
                <th className="p-4 font-medium">Product Details</th>
                <th className="p-4 font-medium">Price</th>
                <th className="p-4 font-medium">Stock / Status</th>
                <th className="p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {products?.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="p-4">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt={p.name} className="w-12 h-12 object-cover rounded border border-slate-200" />
                    ) : (
                      <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center text-xl">📦</div>
                    )}
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">SKU: {p.sku} • {p.category_name}</p>
                  </td>
                  <td className="p-4 font-medium">${p.price}</td>
                  <td className="p-4">
                    <p className="text-slate-800 font-medium">{p.available_qty} <span className="text-slate-400 font-normal">avail</span></p>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 space-x-3">
                    <button onClick={() => openEditModal(p)} className="text-emerald-600 hover:underline font-medium">Edit</button>
                    <button onClick={() => { setImageUploadId(p.id); setErrorMsg(""); }} className="text-blue-600 hover:underline font-medium">Image</button>
                    <button onClick={() => handleHide(p.id)} disabled={hideProduct.isPending} className="text-red-600 hover:underline font-medium disabled:opacity-50">Hide</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {(showCreateModal || editingProduct) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-xl font-bold mb-4">{editingProduct ? "Edit Product Metadata" : "Create New Product"}</h2>
            
            {errorMsg && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded border border-red-200">{errorMsg}</div>}
            
            <form onSubmit={editingProduct ? handleEditSubmit : handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Name *</label>
                  <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SKU {editingProduct ? "(Read Only)" : "*"}</label>
                  <input required disabled={!!editingProduct} value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brand</label>
                  <input value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price *</label>
                  <input required type="number" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm" rows={3} />
              </div>

              <div className="flex gap-4 items-end bg-slate-50 p-3 rounded border border-slate-200">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                  <select required value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm bg-white">
                    <option value="">Select a Category</option>
                    {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="flex-1 flex gap-2">
                  <input placeholder="New category name..." value={newCatName} onChange={e => setNewCatName(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm" />
                  <button type="button" onClick={handleCreateCategory} disabled={createCategory.isPending || !newCatName} className="bg-slate-800 text-white px-3 py-2 rounded text-xs whitespace-nowrap disabled:opacity-50">Add Cat</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Low Stock Threshold</label>
                  <input required type="number" value={formData.low_stock_threshold} onChange={e => setFormData({...formData, low_stock_threshold: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm" />
                </div>
                {/* STRICT BOUNDARY: Total Stock is ONLY allowed on creation */}
                {!editingProduct && (
                  <div>
                    <label className="block text-xs font-medium text-emerald-700 mb-1">Initial Total Stock *</label>
                    <input required type="number" value={formData.total_stock} onChange={e => setFormData({...formData, total_stock: e.target.value})} className="w-full border border-emerald-300 bg-emerald-50 rounded p-2 text-sm" placeholder="Set initial stock..." />
                    <p className="text-[10px] text-slate-500 mt-1">Cannot be edited later. Use Stock Movements.</p>
                  </div>
                )}
                {editingProduct && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                    <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full border border-slate-300 rounded p-2 text-sm">
                      <option value="active">Active</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => { setShowCreateModal(false); setEditingProduct(null); }} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded text-sm font-medium">Cancel</button>
                <button type="submit" disabled={createProduct.isPending || updateProduct.isPending} className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded text-sm font-medium disabled:opacity-50">
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMAGE UPLOAD MODAL */}
      {imageUploadId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-bold mb-4">Upload Product Image</h2>
            {errorMsg && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded border border-red-200">{errorMsg}</div>}
            
            <form onSubmit={handleImageUpload} className="space-y-4">
              <input 
                type="file" 
                accept="image/jpeg, image/png, image/webp" 
                onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
              />
              <p className="text-xs text-slate-500">Max size: 2MB. Valid formats: JPG, PNG, WEBP.</p>
              
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setImageUploadId(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded text-sm font-medium">Cancel</button>
                <button type="submit" disabled={!selectedFile || uploadImage.isPending} className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded text-sm font-medium disabled:opacity-50">
                  {uploadImage.isPending ? "Uploading..." : "Upload Image"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}