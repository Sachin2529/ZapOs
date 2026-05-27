import React, { useState, useEffect } from 'react';
import {
  Plus, Search, Pencil, Trash2, RefreshCw,
  Package, AlertTriangle, FlaskConical
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const UNITS = ['pcs', 'kg', 'g', 'L', 'ml', 'box', 'pack', 'dozen', 'ltr'];

const defaultForm = {
  name: '', unit: 'pcs', quantity: '', min_threshold: '',
  cost_per_unit: '', category: '', notes: ''
};

const StockItems = () => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [adjustValue, setAdjustValue] = useState('');
  const [adjustType, setAdjustType] = useState('add');
  const [form, setForm] = useState(defaultForm);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => { fetchItems(); }, []);

  const fetchItems = async () => {
    try {
      setIsLoading(true);
      
      const res = await authFetch(`${API_BASE}/api/stock-items`);
      if (res.ok) {
        const json = await res.json();
        setItems(json.data || []);
      }
    } catch (err) {
      toast.error('Failed to fetch stock items');
    } finally {
      setIsLoading(false);
    }
  };

  const openAdd = () => {
    setEditingItem(null);
    setForm(defaultForm);
    setIsFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      unit: item.unit,
      quantity: item.quantity,
      min_threshold: item.min_threshold,
      cost_per_unit: item.cost_per_unit,
      category: item.category || '',
      notes: item.notes || ''
    });
    setIsFormOpen(true);
  };

  const openAdjust = (item) => {
    setAdjustingItem(item);
    setAdjustValue('');
    setAdjustType('add');
    setIsAdjustOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.unit) {
      toast.error('Name and Unit are required');
      return;
    }
    try {
      setIsLoading(true);
      const url = editingItem
        ? `${API_BASE}/api/stock-items/${editingItem.id}`
        : `${API_BASE}/api/stock-items`;
      const method = editingItem ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (res.ok) {
        toast.success(editingItem ? 'Stock item updated' : 'Stock item created');
        setIsFormOpen(false);
        fetchItems();
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to save');
      }
    } catch (err) {
      toast.error('Failed to save stock item');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdjust = async () => {
    if (!adjustValue || isNaN(adjustValue)) {
      toast.error('Enter a valid number');
      return;
    }
    const adjustment = adjustType === 'add'
      ? parseFloat(adjustValue)
      : -parseFloat(adjustValue);

    try {
      const res = await authFetch(`${API_BASE}/api/stock-items/${adjustingItem.id}/adjust`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adjustment })
      });
      if (res.ok) {
        toast.success(`Stock ${adjustType === 'add' ? 'added' : 'deducted'} successfully`);
        setIsAdjustOpen(false);
        fetchItems();
      } else {
        toast.error('Failed to adjust stock');
      }
    } catch (err) {
      toast.error('Failed to adjust stock');
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      const res = await authFetch(`${API_BASE}/api/stock-items/${deletingItem.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('Stock item deleted');
        setDeletingItem(null);
        fetchItems();
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to delete');
      }
    } catch (err) {
      toast.error('Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = items.filter(i =>
    i.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    i.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const lowStock = items.filter(i =>
    parseFloat(i.min_threshold) > 0 &&
    parseFloat(i.quantity) <= parseFloat(i.min_threshold)
  );

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Header */}
      <header className="p-6 shrink-0 bg-card/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight flex items-center gap-3">
              <FlaskConical className="w-8 h-8 text-primary" /> STOCK ITEMS
            </h1>
            <p className="text-muted-foreground text-sm font-medium">
              Manage {items.length} raw materials and ingredients.
            </p>
          </div>
          <Button className="gap-2 font-bold shadow-lg shadow-primary/20" onClick={openAdd}>
            <Plus className="w-4 h-4" /> ADD STOCK ITEM
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-card border border-border/50">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Total Items</p>
                <p className="text-xl font-bold mt-1">{items.length}</p>
              </div>
              <div className="p-2 bg-primary/10 rounded-lg">
                <Package className="text-primary w-4 h-4" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border/50">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Low Stock</p>
                <p className="text-xl font-bold text-destructive mt-1">{lowStock.length}</p>
              </div>
              <div className="p-2 bg-destructive/10 rounded-lg">
                <AlertTriangle className="text-destructive w-4 h-4" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border border-border/50">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Categories</p>
                <p className="text-xl font-bold mt-1">
                  {new Set(items.map(i => i.category).filter(Boolean)).size}
                </p>
              </div>
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <FlaskConical className="text-blue-500 w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search stock items..."
              className="pl-10 h-11 bg-card"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" className="h-11 w-11" onClick={fetchItems}>
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </header>

      {/* Table */}
      <main className="flex-1 overflow-hidden p-6">
        <ScrollArea className="h-full rounded-2xl shadow-2xl">
          <Table>
            <TableHeader className="bg-card/90 sticky top-0 z-10">
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Item Name</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Category</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Quantity</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Min Threshold</TableHead>
                <TableHead className="font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Cost/Unit</TableHead>
                <TableHead className="text-right font-bold uppercase text-[11px] tracking-widest text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(item => {
                const isLow = parseFloat(item.min_threshold) > 0 &&
                  parseFloat(item.quantity) <= parseFloat(item.min_threshold);
                return (
                  <TableRow key={item.id} className="hover:bg-secondary/40 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <FlaskConical className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-bold text-sm uppercase">{item.name}</p>
                          {item.notes && <p className="text-[10px] text-muted-foreground">{item.notes}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-bold uppercase">
                        {item.category || 'GENERAL'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className={`text-lg font-bold ${isLow ? 'text-destructive' : ''}`}>
                          {parseFloat(item.quantity).toFixed(2)}
                          <span className="text-[10px] text-muted-foreground font-bold ml-1 uppercase">
                            {item.unit}
                          </span>
                        </span>
                        {isLow && (
                          <span className="text-[8px] font-bold text-destructive uppercase animate-pulse">
                            Low Stock
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium">
                        {parseFloat(item.min_threshold) > 0
                          ? `${item.min_threshold} ${item.unit}`
                          : '—'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-bold text-primary">
                        {parseFloat(item.cost_per_unit) > 0
                          ? `₹${parseFloat(item.cost_per_unit).toFixed(2)}`
                          : '—'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-[10px] font-bold gap-1"
                          onClick={() => openAdjust(item)}
                        >
                          <Plus className="w-3 h-3" /> Adjust
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="w-4 h-4 text-primary" />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 hover:text-red-500 hover:bg-red-50"
                          onClick={() => setDeletingItem(item)}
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
          {filtered.length === 0 && (
            <div className="p-32 text-center">
              <FlaskConical className="w-16 h-16 text-muted mx-auto mb-4" />
              <h3 className="text-xl font-bold text-muted-foreground uppercase">No Stock Items</h3>
              <p className="text-muted-foreground text-sm mt-2">
                Click 'ADD STOCK ITEM' to add raw materials or ingredients.
              </p>
            </div>
          )}
        </ScrollArea>
      </main>

      {/* Add/Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="bg-card max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold tracking-tighter">
              {editingItem ? 'EDIT STOCK ITEM' : 'NEW STOCK ITEM'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs">
              {editingItem ? 'Update stock item details.' : 'Add a new raw material or ingredient.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Item Name *</Label>
              <Input
                placeholder="e.g. Cake Base 1/2kg"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Unit *</Label>
              <div className="flex gap-2">
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={UNITS.includes(form.unit) ? form.unit : 'custom'}
                  onChange={e => {
                    if (e.target.value !== 'custom') setForm({ ...form, unit: e.target.value });
                  }}
                >
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  <option value="custom">Custom...</option>
                </select>
              </div>
              {!UNITS.includes(form.unit) && (
                <Input
                  placeholder="Custom unit"
                  value={form.unit}
                  onChange={e => setForm({ ...form, unit: e.target.value })}
                  className="mt-1"
                />
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                {editingItem ? 'Update Quantity' : 'Initial Quantity'}
              </Label>
              <Input
                type="number"
                placeholder="0"
                value={form.quantity}
                onChange={e => setForm({ ...form, quantity: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Min Threshold</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.min_threshold}
                onChange={e => setForm({ ...form, min_threshold: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Cost Per Unit (₹)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={form.cost_per_unit}
                onChange={e => setForm({ ...form, cost_per_unit: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Category</Label>
              <Input
                placeholder="e.g. Dairy, Flour"
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
              />
            </div>

            <div className="col-span-2 space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Notes</Label>
              <Input
                placeholder="Optional notes"
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={isLoading}>
              {isLoading ? 'Saving...' : editingItem ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust Quantity Dialog */}
      <Dialog open={isAdjustOpen} onOpenChange={setIsAdjustOpen}>
        <DialogContent className="bg-card max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">ADJUST STOCK</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {adjustingItem?.name} — Current: {adjustingItem?.quantity} {adjustingItem?.unit}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={adjustType === 'add' ? 'default' : 'outline'}
                onClick={() => setAdjustType('add')}
                className="h-12 font-bold"
              >
                + Add Stock
              </Button>
              <Button
                variant={adjustType === 'deduct' ? 'default' : 'outline'}
                onClick={() => setAdjustType('deduct')}
                className="h-12 font-bold"
              >
                − Deduct Stock
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                Amount to {adjustType === 'add' ? 'Add' : 'Deduct'} ({adjustingItem?.unit})
              </Label>
              <Input
                type="number"
                placeholder="0"
                value={adjustValue}
                onChange={e => setAdjustValue(e.target.value)}
                autoFocus
              />
            </div>
            {adjustValue && (
              <p className="text-xs text-muted-foreground">
                New quantity: <span className="font-bold text-primary">
                  {Math.max(0,
                    parseFloat(adjustingItem?.quantity || 0) +
                    (adjustType === 'add' ? parseFloat(adjustValue) : -parseFloat(adjustValue))
                  ).toFixed(2)} {adjustingItem?.unit}
                </span>
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdjustOpen(false)}>Cancel</Button>
            <Button onClick={handleAdjust}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deletingItem} onOpenChange={open => !open && setDeletingItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Stock Item?</AlertDialogTitle>
            <AlertDialogDescription>
              Delete <strong>{deletingItem?.name}</strong>? This cannot be undone.
              Items used in products cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600"
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default StockItems;