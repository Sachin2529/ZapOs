import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Pencil,
  TrendingUp,
  AlertTriangle,
  Package,
  RefreshCw,
  MoreVertical,
  Download,
  Upload,
  Share2,
  Mail,
  MessageSquare,
  FileSpreadsheet,
  Image as ImageIcon,
  Trash2,
  FlaskConical,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from 'sonner';
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Inventory = () => {
  const { authFetch } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [ownerPhone, setOwnerPhone] = useState('');
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [stockItems, setStockItems] = useState([]);
  const [bomItems, setBomItems] = useState([]); // [{ stock_item_id, stock_item_name, unit, quantity_used }]
  const [bomSearch, setBomSearch] = useState('');

  // New Product Form State
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    cost_price: '',
    category: '',
    stock_quantity: '',
    unit: 'pcs',
    barcode: '',
    min_stock_threshold: '10',
    image_url: ''
  });

  const fileInputRef = useRef(null);
  const csvImportRef = useRef(null);

  useEffect(() => {
    fetchProducts();
    fetchSettings();
    fetchStockItems();
  }, []);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const response = await authFetch(`${API_BASE}/api/stock/all`);
      if (response.ok) {
        const json = await response.json();
        setProducts(json.data || json);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to sync inventory');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStockItems = async () => {
  try {
    const res = await authFetch(`${API_BASE}/api/stock-items`);
    if (res.ok) {
      const json = await res.json();
      setStockItems(json.data || []);
    }
  } catch (err) {
    console.error('Failed to fetch stock items');
  }
};

  const fetchSettings = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/settings/owner-phone`);
      if (response.ok) {
        const json = await response.json();
        setOwnerPhone(json.data || '');
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const handleEdit = (product) => {
  console.log("Edit product:", product);
  // later → open dialog
};
  const addBomItem = (stockItem) => {
  const exists = bomItems.find(b => b.stock_item_id === stockItem.id);
  if (exists) {
    toast.error('Already added');
    return;
  }
  setBomItems([...bomItems, {
    stock_item_id: stockItem.id,
    stock_item_name: stockItem.name,
    unit: stockItem.unit,
    quantity_used: 1
  }]);
  setBomSearch('');
};

const removeBomItem = (stockItemId) => {
  setBomItems(bomItems.filter(b => b.stock_item_id !== stockItemId));
};

const updateBomQty = (stockItemId, qty) => {
  setBomItems(bomItems.map(b =>
    b.stock_item_id === stockItemId ? { ...b, quantity_used: qty } : b
  ));
};

const handleDeleteProduct = async () => {
  try {
    setIsDeleting(true);

    const res = await authFetch(`${API_BASE}/api/stock/${deletingProduct.id}`, {
      method: "DELETE",
    });

    if (res.ok) {
      toast.success("Product deleted");
      setDeletingProduct(null);
      fetchProducts();
    } else {
      throw new Error("Delete failed");
    }
  } catch (err) {
    toast.error("Error deleting product");
  } finally {
    setIsDeleting(false);
  }
};

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) {
      toast.error('Name and Price are required');
      return;
    }

    try {
      setIsLoading(true);

      const bulkRes = await authFetch(`${API_BASE}/api/stock/bulk-upsert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products: [{
            name: newProduct.name,
            price: parseFloat(newProduct.price),
            cost_price: parseFloat(newProduct.cost_price || 0),
            stock_quantity: parseFloat(newProduct.stock_quantity || 0),
            category: newProduct.category || 'General',
            barcode: newProduct.barcode,
            unit: newProduct.unit,
            image_url: newProduct.image_url
          }]
        })
      });

      if (bulkRes.ok) {
        const bulkJson = await bulkRes.json();
        console.log('bulk upsert response:', bulkJson);

        // Save BOM if any stock items were added
        if (bomItems.length > 0) {
          const savedProduct = bulkJson.data?.[0];
          if (savedProduct?.id) {
            await authFetch(`${API_BASE}/api/stock-items/bom/${savedProduct.id}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: bomItems })
            });
          }
        }

        toast.success(`Product ${newProduct.name} saved successfully`);
        setIsAddModalOpen(false);
        setNewProduct({
          name: '', price: '', cost_price: '', category: '',
          stock_quantity: '', unit: 'pcs', barcode: '',
          min_stock_threshold: '10', image_url: ''
        });
        setBomItems([]);
        fetchProducts();
      } else {
        throw new Error('Failed to save product');
      }
    } catch (error) {
      toast.error('Failed to add product');
    } finally {
      setIsLoading(false);
    }
  };  // ← this closing brace was missing

  const handleCSVImport = async (e) => {  // ← now correctly outside handleAddProduct
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      const lines = text.split('\n');
      const headers = lines[0].split(',');

      const parsedProducts = lines.slice(1).map(line => {
        const values = line.split(',');
        if (values.length < 2) return null;

        // Simple mapping based on assumed header: name,stock,price,cost,category,barcode,unit
        return {
          name: values[0]?.trim(),
          stock_quantity: parseFloat(values[1]) || 0,
          price: parseFloat(values[2]) || 0,
          cost_price: parseFloat(values[3]) || 0,
          category: values[4]?.trim() || 'General',
          barcode: values[5]?.trim(),
          unit: values[6]?.trim() || 'pcs'
        };
      }).filter(Boolean);

      if (parsedProducts.length === 0) {
        toast.error('No valid products found in CSV');
        return;
      }

      try {
        setIsLoading(true);
        const response = await authFetch(`${API_BASE}/api/stock/bulk-upsert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: parsedProducts })
        });

        if (response.ok) {
          toast.success(`Imported ${parsedProducts.length} products`);
          fetchProducts();
        } else {
          toast.error('Failed to import CSV');
        }
      } catch (error) {
        toast.error('Import error');
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const exportToCSV = () => {
    const headers = ['Name', 'Stock', 'Sale Price', 'Cost Price', 'Category', 'Barcode', 'Unit'];
    const rows = products.map(p => [
      p.name,
      p.stock_quantity,
      p.price,
      p.cost_price || 0,
      p.category || '',
      p.barcode || '',
      p.unit || 'pcs'
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const sendToWhatsApp = () => {
    const lowStock = products.filter(p => p.stock_quantity < (p.min_stock_threshold || 10));
    const message = `*📦 INVENTORY REPORT - ${new Date().toLocaleDateString()}*\n\n` +
      `*Total Valuation:* ₹${products.reduce((s, p) => s + (p.price * p.stock_quantity), 0).toLocaleString()}\n` +
      `*Total SKUs:* ${products.length}\n` +
      `*Low Stock Items:* ${lowStock.length}\n\n` +
      `*Critical Items List:*\n` +
      lowStock.map(p => `• ${p.name}: ${p.stock_quantity} ${p.unit}`).join('\n') +
      `\n\n_Powered by ZapOs - Ask your business, it answers_`;

    const cleanPhone = (ownerPhone || '910000000000').replace(/\D/g, '');
    const formattedPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const sendToEmail = () => {
    const lowStock = products.filter(p => p.stock_quantity < (p.min_stock_threshold || 10));
    const subject = `Inventory Report - ${new Date().toLocaleDateString()}`;
    const body = `INVENTORY STATUS REPORT\n\n` +
      `Valuation: INR ${products.reduce((s, p) => s + (p.price * p.stock_quantity), 0).toLocaleString()}\n` +
      `Total Products: ${products.length}\n` +
      `Low Stock Alert: ${lowStock.length} items\n\n` +
      `CRITICAL STOCK ITEMS:\n` +
      lowStock.map(p => `- ${p.name}: ${p.stock_quantity} ${p.unit}`).join('\n');

    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct({ ...newProduct, image_url: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const quickStockUpdate = async (id, currentStock, delta) => {
    try {
      const newStock = Math.max(0, currentStock + delta);
      const response = await authFetch(`${API_BASE}/api/stock/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock_quantity: newStock })
      });
      if (response.ok) {
        setProducts(products.map(p => p.id === id ? { ...p, stock_quantity: newStock } : p));
        toast.success(`Stock updated to ${newStock}`, { duration: 1000 });
      }
    } catch (error) {
      toast.error('Failed to update stock');
    }
  };

  const filteredProducts = products.filter(p =>
    p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.barcode?.includes(searchQuery)
  );

  const calculateMargin = (price, cost) => {
    if (!price || !cost || price <= 0) return 0;
    return (((price - cost) / price) * 100).toFixed(1);
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      {/* Header */}
      <header className="p-6 shrink-0 bg-card/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight flex items-center gap-3">
              <Package className="text-primary w-8 h-8" /> INVENTORY
            </h1>
            <p className="text-muted-foreground text-sm font-medium">Efficiently manage {products.length} products and stock levels.</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => csvImportRef.current.click()} className="gap-2 text-xs bg-secondary/50">
              <Upload className="w-3.5 h-3.5" /> Import CSV
            </Button>
            <input type="file" ref={csvImportRef} className="hidden" accept=".csv" onChange={handleCSVImport} />

            <Button variant="outline" size="sm" onClick={exportToCSV} className="gap-2 text-xs bg-neutral-900/50">
              <Download className="w-3.5 h-3.5" /> Export Data
            </Button>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2 text-xs bg-neutral-900/50">
                  <Share2 className="w-3.5 h-3.5" /> Send Report
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card text-foreground">
                <DialogHeader>
                  <DialogTitle>Send Inventory Report</DialogTitle>
                  <DialogDescription className="text-muted-foreground text-xs">
                    Dispatch current inventory and low-stock alerts to the owner.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                  <Button variant="outline" onClick={sendToWhatsApp} className="h-20 flex flex-col gap-2 bg-secondary hover:bg-primary/10 transition-all">
                    <MessageSquare className="w-6 h-6 text-primary" /> WhatsApp
                  </Button>
                  <Button variant="outline" onClick={sendToEmail} className="h-20 flex flex-col gap-2 bg-secondary hover:bg-blue-500/10 transition-all">
                    <Mail className="w-6 h-6 text-blue-500" /> Email Report
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 font-bold shadow-lg shadow-primary/20">
                  <Plus className="w-4 h-4" /> ADD PRODUCT
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card text-foreground max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold tracking-tighter">NEW PRODUCT ENTRY</DialogTitle>
                  <DialogDescription className="text-muted-foreground">Fill in the technical details for the new inventory item.</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleAddProduct} className="grid grid-cols-2 gap-6 py-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase font-bold text-muted-foreground">Product Name</Label>
                      <Input
                        placeholder="e.g. Coca Cola 500ml"
                        className="bg-neutral-800 -none"
                        value={newProduct.name}
                        onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Sale Price (₹)</Label>
                        <Input
                          type="number"
                          placeholder="0.00"
                          className="bg-neutral-800 -none"
                          value={newProduct.price}
                          onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Cost Price (₹)</Label>
                        <Input
                          type="number"
                          placeholder="0.00"
                          className="bg-neutral-800 -none"
                          value={newProduct.cost_price}
                          onChange={e => setNewProduct({ ...newProduct, cost_price: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Category</Label>
                        <Input
                          placeholder="e.g. Beverages"
                          className="bg-neutral-800 -none"
                          value={newProduct.category}
                          onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Stock Qty</Label>
                        <Input
                          type="number"
                          placeholder="0"
                          className="bg-neutral-800 -none"
                          value={newProduct.stock_quantity}
                          onChange={e => setNewProduct({ ...newProduct, stock_quantity: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase font-bold text-muted-foreground">Product Image</Label>
                      <div
                        onClick={() => fileInputRef.current.click()}
                        className="rounded-xl h-24 flex flex-col items-center justify-center cursor-pointer hover:bg-secondary transition-colors relative group"
                      >
                        {newProduct.image_url ? (
                          <>
                            <img src={newProduct.image_url} alt="Preview" className="h-full w-full object-cover rounded-xl" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-xl transition-opacity">
                              <RefreshCw className="w-6 h-6" />
                            </div>
                          </>
                        ) : (
                          <>
                            <ImageIcon className="w-6 h-6 text-muted-foreground mb-1" />
                            <span className="text-[10px] text-muted-foreground">Upload Image</span>
                          </>
                        )}
                      </div>
                      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs uppercase font-bold text-muted-foreground">Barcode / SKU</Label>
                      <Input
                        placeholder="Scan or Type"
                        className="bg-neutral-800 -none"
                        value={newProduct.barcode}
                        onChange={e => setNewProduct({ ...newProduct, barcode: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Unit</Label>
                        <Input
                          placeholder="pcs, kg, box"
                          className="bg-neutral-800 -none"
                          value={newProduct.unit}
                          onChange={e => setNewProduct({ ...newProduct, unit: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-bold text-muted-foreground">Min. Threshold</Label>
                        <Input
                          type="number"
                          placeholder="10"
                          className="bg-neutral-800 -none"
                          value={newProduct.min_stock_threshold}
                          onChange={e => setNewProduct({ ...newProduct, min_stock_threshold: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                  {/* BOM Section */}
<div className="col-span-2 space-y-3 border border-border/50 rounded-xl p-4 bg-secondary/20">
  <div className="flex items-center justify-between">
    <Label className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
      <FlaskConical className="w-3.5 h-3.5" /> Stock Items Used (Optional)
    </Label>
    <span className="text-[10px] text-muted-foreground">Leave empty if not applicable</span>
  </div>

  {/* Search & Add Stock Item */}
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
    <Input
      placeholder="Search stock items to add..."
      className="pl-9 h-9 text-sm bg-background"
      value={bomSearch}
      onChange={e => setBomSearch(e.target.value)}
    />
    {/* Dropdown */}
    {bomSearch && (
      <div className="absolute top-10 left-0 right-0 z-50 bg-card border border-border rounded-lg shadow-xl max-h-40 overflow-y-auto">
        {stockItems
          .filter(s =>
            s.name.toLowerCase().includes(bomSearch.toLowerCase()) &&
            !bomItems.find(b => b.stock_item_id === s.id)
          )
          .map(s => (
            <div
              key={s.id}
              className="px-3 py-2 hover:bg-secondary cursor-pointer text-sm flex items-center justify-between"
              onClick={() => addBomItem(s)}
            >
              <span className="font-medium">{s.name}</span>
              <span className="text-[10px] text-muted-foreground">
                {s.quantity} {s.unit} available
              </span>
            </div>
          ))
        }
        {stockItems.filter(s =>
          s.name.toLowerCase().includes(bomSearch.toLowerCase()) &&
          !bomItems.find(b => b.stock_item_id === s.id)
        ).length === 0 && (
          <div className="px-3 py-2 text-sm text-muted-foreground">No stock items found</div>
        )}
      </div>
    )}
  </div>

  {/* Added BOM Items */}
  {bomItems.length > 0 && (
    <div className="space-y-2">
      {bomItems.map(item => (
        <div key={item.stock_item_id} className="flex items-center gap-2 bg-background rounded-lg px-3 py-2">
          <span className="text-sm font-medium flex-1">{item.stock_item_name}</span>
          <Input
            type="number"
            className="h-7 w-20 text-xs text-center"
            value={item.quantity_used}
            min="0.01"
            step="0.01"
            onChange={e => updateBomQty(item.stock_item_id, e.target.value)}
          />
          <span className="text-[10px] text-muted-foreground w-8">{item.unit}</span>
          <Button
            variant="ghost" size="icon"
            className="h-6 w-6 hover:text-red-500"
            onClick={() => removeBomItem(item.stock_item_id)}
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  )}

  {bomItems.length === 0 && !bomSearch && (
    <p className="text-[11px] text-muted-foreground text-center py-2">
      No stock items linked — product won't deduct raw materials on sale
    </p>
  )}
</div>
                  <div className="col-span-2">
                    <Button type="submit" disabled={isLoading} className="w-full h-12 font-bold text-lg gap-2">
                      {isLoading ? 'SAVING...' : <><Plus className="w-5 h-5" /> RECOGNIZE & SAVE PRODUCT</>}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-card shadow-sm border border-border/50">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Total Value</p>
                  <p className="text-xl font-bold mt-1">₹{products.reduce((s, p) => s + (p.price * p.stock_quantity), 0).toLocaleString()}</p>
                </div>
                <div className="p-2 bg-primary/10 rounded-lg"><TrendingUp className="text-primary w-4 h-4" /></div>
              </CardContent>
            </Card>
            <Card className="bg-card shadow-sm border border-border/50">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Critical Items</p>
                  <p className="text-xl font-bold text-destructive mt-1">{products.filter(p => p.stock_quantity < (p.min_stock_threshold || 10)).length}</p>
                </div>
                <div className="p-2 bg-destructive/10 rounded-lg"><AlertTriangle className="text-destructive w-4 h-4" /></div>
              </CardContent>
            </Card>
            <Card className="bg-card shadow-sm border border-border/50">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Active SKUs</p>
                  <p className="text-xl font-bold mt-1">{products.length}</p>
                </div>
                <div className="p-2 bg-blue-500/10 rounded-lg"><Package className="text-blue-500 w-4 h-4" /></div>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col md:flex-row gap-4 p-1">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search products by name, category, or barcode..."
                className="pl-10 h-11 bg-card border-border text-sm rounded-lg focus:ring-primary/20 transition-all font-medium"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <Button className="h-11 px-8 font-bold rounded-lg" onClick={fetchProducts}>
              Search
            </Button>
            <Button variant="outline" onClick={fetchProducts} className="h-11 w-11 rounded-lg border-border bg-card shrink-0">
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </header>

      {/* Product Table */}
      <main className="flex-1 overflow-hidden p-6 bg-background">
        <ScrollArea className="h-full rounded-2xl shadow-2xl">
          <Table>
            <TableHeader className="bg-card/90 backdrop-blur-md sticky top-0 z-10">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[350px] font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Product Analysis</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-neutral-500">Category</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-neutral-500">Current Stock</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-neutral-500">Valuation</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-neutral-500">Margin</TableHead>
                <TableHead className="text-right font-bold uppercase text-[11px] tracking-widest text-neutral-500">Actions</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map(product => {
                const isLow = product.stock_quantity < (product.min_stock_threshold || 10);
                const margin = calculateMargin(product.price, product.cost_price);

                return (
                  <TableRow key={product.id} className="hover:bg-secondary/40 transition-colors">
                    <TableCell className="py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-card flex items-center justify-center shrink-0 overflow-hidden">
                          {product.image_url ? (
                            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate uppercase tracking-tight">{product.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono flex items-center gap-2 mt-0.5 uppercase tracking-tighter">
                            BC: {product.barcode || 'NO-REF'} <span className="text-muted-foreground">|</span> SKU: {product.id}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-card text-muted-foreground text-[10px] font-bold uppercase tracking-widest px-2 py-0.5">
                        {product.category || 'GENERAL'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-bold ${isLow ? 'text-destructive' : 'text-foreground'}`}>
                            {product.stock_quantity}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-bold uppercase">{product.unit || 'pcs'}</span>
                        </div>
                        {isLow && <span className="text-[8px] font-bold text-destructive uppercase tracking-tighter animate-pulse">Critical Restock Required</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <div className="text-sm font-bold text-primary">₹{parseFloat(product.price || 0).toFixed(2)}</div>
                        <div className="text-[10px] text-muted-foreground font-bold">Cost: ₹{parseFloat(product.cost_price || 0).toFixed(2)}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {margin > 0 ? (
                        <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-2 py-1 rounded-lg text-[11px] font-bold">
                          {margin}% <TrendingUp className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button variant="outline" size="sm" className="h-8 bg-card text-[10px] font-bold" onClick={() => quickStockUpdate(product.id, product.stock_quantity, -1)}>-1</Button>
                        <Button variant="outline" size="sm" className="h-8 bg-card text-[10px] font-bold" onClick={() => quickStockUpdate(product.id, product.stock_quantity, 1)}>+1</Button>
                        <Button variant="outline" size="sm" className="h-8 bg-card text-[10px] font-bold" onClick={() => quickStockUpdate(product.id, product.stock_quantity, 10)}>+10</Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
  <div className="flex items-center justify-center gap-1">

    {/* EDIT */}
    <Button
      variant="ghost"
      size="icon"
      onClick={() => handleEdit(product)}
      className="h-8 w-8"
    >
      <Pencil className="w-4 h-4 text-primary" />
    </Button>

    {/* DELETE */}
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setDeletingProduct(product)}
      className="h-8 w-8 hover:text-red-500 hover:bg-red-50"
    >
      <Trash2 className="w-4 h-4" />
    </Button>

  </div>
</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {filteredProducts.length === 0 && (
            <div className="p-32 text-center">
              <Package className="w-16 h-16 text-muted mx-auto mb-4" />
              <h3 className="text-xl font-bold text-muted-foreground uppercase tracking-tighter">No Units Detected</h3>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto mt-2">The catalog is currently empty. Click 'ADD PRODUCT' or import a CSV to populate your store.</p>
            </div>
          )}
        </ScrollArea>
      </main>
      <AlertDialog
  open={!!deletingProduct}
  onOpenChange={(open) => !open && setDeletingProduct(null)}
>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Delete Product?</AlertDialogTitle>
      <AlertDialogDescription>
        Delete <strong>{deletingProduct?.name}</strong> from inventory?
      </AlertDialogDescription>
    </AlertDialogHeader>

    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>

      <AlertDialogAction
        onClick={handleDeleteProduct}
        className="bg-red-500 hover:bg-red-600"
      >
        {isDeleting ? "Deleting..." : "Delete"}
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>


    </div>
  );
};

export default Inventory;
