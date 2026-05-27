import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Eye, Trash2, Calendar, User, ShoppingBag, Receipt } from 'lucide-react';
import { useAuth } from '../context/AuthContext';


const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const History = () => {
  const { authFetch } = useAuth();
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const response = await authFetch(`${API_BASE}/api/sales/recent?limit=50`);
      if (response.ok) {
        const json = await response.json();
        setSales(json.data || []);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSale = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await authFetch(`${API_BASE}/api/sales/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setSales(sales.filter(sale => sale.id !== id));
      } else {
        alert("Failed to delete record");
      }
    } catch (error) {
      console.error('Error deleting record:', error);
      alert("Error deleting record");
    }
  };

  const handleShowBill = (sale) => {
    setSelectedSale(sale);
    setIsModalOpen(true);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Helper to parse items helper
  const getItems = (itemsJson) => {
    return typeof itemsJson === 'string' ? JSON.parse(itemsJson) : (itemsJson || []);
  }

  return (
    <div className="p-6 w-full mx-auto space-y-6 bg-background">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary tracking-tight">TRANSACTION HISTORY</h1>
          <p className="text-muted-foreground">Reviewing recent sales and generated receipts</p>
        </div>
        <Button onClick={fetchHistory} variant="outline" size="sm">
          Refresh
        </Button>
      </header>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">Date</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Loading history...
                </TableCell>
              </TableRow>
            ) : sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No transactions found.
                </TableCell>
              </TableRow>
            ) : (
              sales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{formatDate(sale.created_at).split(',')[0]}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(sale.created_at).split(',')[1]}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{sale.invoice_number}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{sale.customer_name || 'Guest'}</span>
                      <span className="text-xs text-muted-foreground">{sale.customer_phone}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary shadow hover:bg-primary/20">
                      {sale.payment_mode || 'CASH'}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    ₹{parseFloat(sale.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleShowBill(sale)}>
                        <Eye className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteSale(sale.id)}>
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Invoice #{selectedSale?.invoice_number} • {selectedSale && formatDate(selectedSale.created_at)}
            </DialogDescription>
          </DialogHeader>

          {selectedSale && (
            <div className="space-y-4">
              <div className="bg-muted p-3 rounded-md flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium">Customer</p>
                  <p className="text-xs text-muted-foreground">{selectedSale.customer_name || 'Guest'} ({selectedSale.customer_phone})</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">Payment Mode</p>
                  <p className="text-xs text-muted-foreground">{selectedSale.payment_mode || 'CASH'}</p>
                </div>
              </div>

              <div className="border rounded-md p-0 overflow-hidden">
                <div className="bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground flex justify-between">
                  <span>Item</span>
                  <span>Total</span>
                </div>
                <div className="divide-y max-h-[200px] overflow-y-auto">
                  {getItems(selectedSale.items_json).map((item, idx) => (
                    <div key={idx} className="px-4 py-2 flex justify-between text-sm">
                      <div className="flex flex-col">
                        <span>{item.name}</span>
                        <span className="text-xs text-muted-foreground">{item.quantity} x ₹{item.price}</span>
                      </div>
                      <span className="font-medium">₹{(item.quantity * item.price).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t">
                <span className="font-bold">Total Amount</span>
                <span className="font-bold text-lg text-primary">₹{parseFloat(selectedSale.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>

              {/* Show GST and Discount if available */}
              {(selectedSale.gst_amount > 0 || selectedSale.discount_amount > 0) && (
                <div className="text-xs text-muted-foreground text-right space-y-1">
                  {selectedSale.gst_amount > 0 && <p>GST: ₹{selectedSale.gst_amount}</p>}
                  {selectedSale.discount_amount > 0 && <p>Discount: -₹{selectedSale.discount_amount}</p>}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default History;
