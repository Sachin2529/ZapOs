import React, { useState, useEffect } from 'react';
import { Search, ShoppingCart, Send, CreditCard, Banknote, Smartphone, Plus, Minus, History, User, Filter, X, Printer, FileText, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Tag, Percent, IndianRupee } from 'lucide-react';
//
import { useAuth } from '../context/AuthContext';


const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Receipt = ({ data }) => {
  if (!data) return null;
  const { cart, total, customerName, customerPhone, invoiceNumber, paymentMode, date } = data;

  return (
    <div className="hidden print:block absolute top-0 left-0 w-[80mm] p-2 bg-white text-black font-mono text-[10px] leading-tight">
      <div className="text-center mb-2">
        <h1 className="text-xl font-bold">ZapOs</h1>
        <p className="text-[8px]">INVOICE #{invoiceNumber}</p>
      </div>
      <Separator className="my-1 border-black" />
      <div className="mb-2">
        <p><strong>Bill To:</strong> {customerName || 'Customer'}</p>
        <p>Phone: {customerPhone}</p>
        <p>Date: {date || new Date().toLocaleDateString('en-IN')}</p>
        <p>Mode: {paymentMode}</p>
      </div>
      <Separator className="my-1 border-black" />

      <div className="flex font-bold border-b border-black pb-1 mb-1">
        <span className="w-[45%]">ITEM</span>
        <span className="w-[20%] text-center">QTY</span>
        <span className="w-[35%] text-right">AMT</span>
      </div>

      {cart.map((item, i) => (
        <div key={i} className="flex mb-1">
          <span className="w-[45%] truncate pr-1">{item.name}</span>
          <span className="w-[20%] text-center">{item.quantity}</span>
          <span className="w-[35%] text-right">{(item.price * item.quantity).toFixed(2)}</span>
        </div>
      ))}

      <Separator className="my-2 border-black" />

      <div className="flex justify-between text-sm font-bold">
        <span>TOTAL:</span>
        <span>₹{parseFloat(total).toFixed(2)}</span>
      </div>

      <div className="text-center mt-4 text-[8px]">
        <p>Thank you for your business!</p>
        <p>Powered by ZapOs</p>
      </div>
    </div>
  );
};

const Checkout = () => {
  const [products, setProducts] = useState([]);
  const { authFetch } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  // Multi-tab state
  const [tabs, setTabs] = useState([
    { id: 1, cart: [], customerPhone: '', customerName: '', paymentMode: 'CASH', customerStats: null }
  ]);
  const [activeTabId, setActiveTabId] = useState(1);

  const [isProcessing, setIsProcessing] = useState(false);
  const [customPaymentMode, setCustomPaymentMode] = useState('');
  const [isAddingPaymentMode, setIsAddingPaymentMode] = useState(false);

  // Helper to get active tab data
  const updateActiveTab = (updates) => {
    setTabs(tabs.map(tab => tab.id === activeTabId ? { ...tab, ...updates } : tab));
  };

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];
  const { cart, customerPhone, customerName, paymentMode, customerStats } = activeTab;

  useEffect(() => {
    fetchProducts();
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        document.getElementById('product-search')?.focus();
      }
      if (e.key === 'F9') {
        e.preventDefault();
        handleCheckout(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, tabs]); // Re-bind keys when active tab changes might be overkill but safe

  const fetchProducts = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/stock/all`);
      if (response.ok) {
        const json = await response.json();
        setProducts(json.data || json);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  // Tab Management
  const addNewTab = () => {
    if (tabs.length >= 5) {
      toast.error("Max 5 tabs allowed");
      return;
    }
    const newId = Math.max(...tabs.map(t => t.id)) + 1;
    setTabs([...tabs, { id: newId, cart: [], customerPhone: '', customerName: '', paymentMode: 'CASH', customerStats: null }]);
    setActiveTabId(newId);
  };

  const closeTab = (e, id) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      toast.error("Cannot close the last tab");
      return;
    }
    const newTabs = tabs.filter(t => t.id !== id);
    setTabs(newTabs);
    if (activeTabId === id) {
      setActiveTabId(newTabs[newTabs.length - 1].id);
    }
  };

  // Customer Lookup
  const handlePhoneChange = async (e) => {
    const phone = e.target.value;

    // Create new tabs array with updated phone for active tab
    // We do this manually instead of updateActiveTab to ensure synchronous update for input
    setTabs(prev => prev.map(tab => {
      if (tab.id === activeTabId) {
        return {
          ...tab,
          customerPhone: phone,
          // Clear stats if phone is invalid length
          customerStats: phone.length !== 10 ? null : tab.customerStats
        };
      }
      return tab;
    }));

    if (phone.length === 10) {
      try {
        const response = await authFetch(`${API_BASE}/api/sales/summary/${phone}`);
        if (response.ok) {
          const json = await response.json();
          if (json.data) {
            // Use functional update to ensure we have latest state
            setTabs(currentTabs => currentTabs.map(tab => {
              if (tab.id === activeTabId) {
                return {
                  ...tab,
                  customerStats: json.data,
                  customerName: json.data.name || tab.customerName
                };
              }
              return tab;
            }));

            if (json.data.name) {
              toast.success(`Welcome back, ${json.data.name}!`);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching customer summary", error);
      }
    }
  };

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      updateActiveTab({
        cart: cart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      });
    } else {
      updateActiveTab({ cart: [...cart, { ...product, quantity: 1 }] });
    }
    toast.success(`+ ${product.name}`, { duration: 1000, position: 'bottom-center' });
  };

  const updateQuantity = (id, delta) => {
    updateActiveTab({
      cart: cart.map(item => {
        if (item.id === id) {
          const newQty = Math.max(0, item.quantity + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      }).filter(item => item.quantity > 0)
    });
  };
  const [offerType, setOfferType] = useState(null); // 'DISCOUNT' | 'REDUCE' | null
  const [offerValue, setOfferValue] = useState('');
  const [isAddingOffer, setIsAddingOffer] = useState(false);  

  const calculateTotal = () => {
  const subtotal = cart.reduce((sum, item) => sum + (parseFloat(item.price || 0) * item.quantity), 0);
  if (!offerType || !offerValue) return subtotal;
  if (offerType === 'DISCOUNT') {
    const pct = Math.min(parseFloat(offerValue) || 0, 100);
    return subtotal - (subtotal * pct / 100);
  }
  if (offerType === 'REDUCE') {
    return Math.max(0, subtotal - (parseFloat(offerValue) || 0));
  }
  return subtotal;
};

const getOfferLabel = () => {
  if (!offerType || !offerValue) return null;
  if (offerType === 'DISCOUNT') return `-${offerValue}%`;
  if (offerType === 'REDUCE') return `-₹${offerValue}`;
};

  const [printData, setPrintData] = useState(null);

  const handleCheckout = async (shouldPrint = false) => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    if (!customerPhone || customerPhone.length < 10) {
      toast.error('Enter a valid phone number');
      return;
    }

    try {
      setIsProcessing(true);
      const saleData = {
        cart: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          unit: item.unit
        })),
        phone: customerPhone,
        customerName: customerName || null,
        paymentMode,
        total: calculateTotal()
      };

      const response = await authFetch(`${API_BASE}/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saleData)
      });

      if (!response.ok) throw new Error('Checkout failed');
      const data = await response.json();

      if (data.success) {
        if (shouldPrint) {
          // Set print data which triggers re-render with Receipt component
          setPrintData({
            ...saleData,
            invoiceNumber: data.data.invoiceNumber,
            date: new Date().toLocaleDateString('en-IN')
          });

          // Wait for render then print
          setTimeout(() => {
            window.print();
            setPrintData(null); // Clear after print dialog closes (effectively)
          }, 100);
        }

        // Show appropriate success message
        if (data.data?.messageSent) {
          toast.success('✅ Receipt sent via WhatsApp!', {
            description: `Invoice ${data.data.invoiceNumber} delivered to ${customerPhone}`,
            duration: 4000
          });
        } else if (data.data?.waLink) {
          toast.success('Sale recorded!', {
            description: 'Click to send receipt manually',
            duration: 4000,
            action: {
              label: 'Send Receipt',
              onClick: () => window.open(data.data.waLink, '_blank')
            }
          });
        } else {
          toast.success('Sale completed successfully!');
        }

        // Clear ONLY existing tab data
        updateActiveTab({
          cart: [],
          customerPhone: '',
          customerName: '',
          customerStats: null
        });
        setSearchQuery('');
        fetchProducts(); // Refresh stock levels
      } else {
        toast.error(data.error?.message || 'Checkout failed');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to process checkout');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddPaymentMode = () => {
    if (!customPaymentMode) return;
    updateActiveTab({ paymentMode: customPaymentMode.toUpperCase() });
    setCustomPaymentMode('');
    setIsAddingPaymentMode(false);
  }

  const categories = ['all', ...new Set(products.map(p => p.category).filter(Boolean))];

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode?.includes(searchQuery);
    const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="h-screen bg-background text-foreground flex flex-col overflow-hidden">
      <Receipt data={printData} />
      <header className="h-16 flex items-center justify-between px-6 shrink-0 bg-card/50 backdrop-blur-md print:hidden">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-primary gap-1.5 px-3 py-1">
            <ShoppingCart className="w-3 h-3" /> Billing POS
          </Badge>

          {/* Multi-Tab Bar */}
          <div className="flex items-center gap-2 overflow-x-auto max-w-[400px]">
            {tabs.map(tab => (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`
                        group flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all
                        ${activeTabId === tab.id ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary hover:bg-secondary/80 text-muted-foreground'}
                    `}
              >
                <span>Bill #{tab.id}</span>
                {tab.cart.length > 0 && <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[9px]">{tab.cart.length}</span>}
                {tabs.length > 1 && (
                  <X
                    className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-400"
                    onClick={(e) => closeTab(e, tab.id)}
                  />
                )}
              </div>
            ))}
            {tabs.length < 5 && (
              <button onClick={addNewTab} className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            id="product-search"
            placeholder="Search or Scan (F2)"
            className="pl-10 h-9 bg-secondary -none focus-visible:ring-primary"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground"><History className="w-4 h-4" /> History</Button>
          <Separator orientation="vertical" className="h-4" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="w-4 h-4" /> Operator
          </div>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Left Pane - Products */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="p-4 bg-background shrink-0">
            <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
              <ScrollArea className="w-full whitespace-nowrap" orientation="horizontal">
                <TabsList className="bg-card inline-flex w-max">
                  {categories.map(cat => (
                    <TabsTrigger key={cat} value={cat} className="capitalize px-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground shrink-0">
                      {cat}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </ScrollArea>
            </Tabs>
          </div>

          <ScrollArea className="flex-1 px-4 pb-4 overflow-y-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="group relative flex flex-col text-left p-3 bg-background hover:bg-secondary transition-all duration-200 border border-primary/50"
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">{product.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">Stock: {product.stock_quantity} {product.unit}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-lg font-bold text-primary">₹{parseFloat(product.price).toFixed(2)}</span>
                    <Badge variant="secondary" className="bg-secondary text-[10px] uppercase">{product.category}</Badge>
                  </div>
                </button>
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <Search className="w-12 h-12 mb-4 opacity-20" />
                <p>No products found in this category</p>
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Right Pane - Cart */}
        <aside className="relative w-[400px] shrink-0 bg-card/50 flex flex-col">
          <div className="p-4 flex items-center justify-between bg-card">
            <h2 className="font-semibold flex items-center gap-2"><ShoppingCart className="w-4 h-4" /> Current Bill #{activeTabId}</h2>
            <Badge variant="secondary">{cart.reduce((s, i) => s + i.quantity, 0)} Items</Badge>
          </div>

          <ScrollArea className="flex-1 overflow-y-auto">
            <div className="p-2 space-y-2">
              {cart.map(item => (
                <div key={item.id} className="flex items-center gap-1 p-2 rounded-xl bg-card/50">
                  <div className="flex-1 w-full">
                    <h4 className="text-sm font-medium truncate">{item.name}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">₹{item.price} per {item.unit || 'unit'}</p>
                  </div>
                  <div className="flex items-center gap-1 bg-card rounded-lg p-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.id, -1)}><Minus className="w-3 h-3" /></Button>
                    <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.id, 1)}><Plus className="w-3 h-3" /></Button>
                  </div>
                  <div className="text-right min-w-[70px]">
                    <div className="text-sm font-bold">₹{(item.price * item.quantity).toFixed(2)}</div>
                  </div>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <ShoppingCart className="w-10 h-10 mb-2 opacity-10" />
                  <p className="text-sm">Start adding items</p>
                </div>
              )}
            </div>
          </ScrollArea>

          <footer className="p-4 bg-card space-y-4 shadow-2xl">
            {/* Customer Section with Stats */}
            <div className={`p-3 rounded-lg ${customerStats ? 'bg-primary/5 border border-primary/20' : 'bg-secondary/30'}`}>
              {customerStats && (
                <div className="mb-3 flex items-center gap-3 text-xs text-primary font-medium">
                  <span className="flex items-center gap-1"><Sparkles className="w-3 h-3" /> Premium Customer</span>
                  <Separator orientation="vertical" className="h-3" />
                  <span>Visits: {customerStats.visitCount}</span>
                  <Separator orientation="vertical" className="h-3" />
                  <span>Spent: ₹{parseFloat(customerStats.totalSpend).toLocaleString()}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground uppercase ml-1">Customer Phone</label>
                  <Input
                    placeholder="9XXXXXXXXX"
                    value={customerPhone}
                    onChange={handlePhoneChange}
                    className="bg-background/50 h-8 text-sm"
                    maxLength={10}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground uppercase ml-1">Name (Auto)</label>
                  <Input
                    placeholder="Name"
                    value={customerName}
                    onChange={e => updateActiveTab({ customerName: e.target.value })}
                    className="bg-background/50 h-8 text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] text-neutral-500 uppercase ml-1 block mb-1">Payment Method</label>
              <div className="flex gap-2 flew-wrap">
                {[
                  { id: 'CASH', icon: Banknote },
                  { id: 'UPI', icon: Smartphone },
                  { id: 'CARD', icon: CreditCard }
                ].map(mode => (
                  <Button
                    key={mode.id}
                    variant={paymentMode === mode.id ? 'default' : 'secondary'}
                    className={`flex-1 h-9 gap-2 text-xs ${paymentMode === mode.id ? 'font-bold' : ''}`}
                    onClick={() => updateActiveTab({ paymentMode: mode.id })}
                  >
                    <mode.icon className="w-3.5 h-3.5" /> {mode.id}
                  </Button>
                ))}

                {/* Custom Payment Mode Button */}
                <Dialog open={isAddingPaymentMode} onOpenChange={setIsAddingPaymentMode}>
                  <DialogTrigger asChild>
                    <Button variant={['CASH', 'UPI', 'CARD'].includes(paymentMode) ? 'secondary' : 'default'} className="h-9 w-9 px-0" onClick={() => setIsAddingPaymentMode(true)}>
                      {['CASH', 'UPI', 'CARD'].includes(paymentMode) ? <Plus className="w-4 h-4" /> : <span className="text-[10px] font-bold truncate max-w-[30px]">{paymentMode.substring(0, 3)}</span>}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Payment Mode</DialogTitle>
                    </DialogHeader>
                    <Input
                      placeholder="e.g. CREDIT, CHECK"
                      value={customPaymentMode}
                      onChange={(e) => setCustomPaymentMode(e.target.value)}
                    />
                    <DialogFooter>
                      <Button onClick={handleAddPaymentMode}>Set Mode</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal</span>
              <span>₹{cart.reduce((sum, item) => sum + (parseFloat(item.price || 0) * item.quantity), 0).toFixed(2)}</span>
              </div>

             {/* Offer Row */}
            <div className="flex justify-between items-center text-sm">
              <Dialog open={isAddingOffer} onOpenChange={setIsAddingOffer}>
              <DialogTrigger asChild>
               <Button variant={offerType ? 'default' : 'outline'} size="sm"className={`h-7 gap-1.5 text-xs px-2 ${offerType ? 'bg-green-600 hover:bg-green-700' : 'border-dashed text-muted-foreground hover:text-foreground'}`}>
                <Tag className="w-3 h-3" />
                {offerType ? getOfferLabel() : 'Add Offer'}
               </Button>
             </DialogTrigger>
            <DialogContent className="max-w-xs">
             <DialogHeader>
            <DialogTitle>Apply Offer</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={offerType === 'DISCOUNT' ? 'default' : 'outline'}
              className="h-16 flex-col gap-1"
              onClick={() => setOfferType('DISCOUNT')}
            >
              <Percent className="w-4 h-4" />
              <span className="text-xs">Discount</span>
              <span className="text-[10px] text-muted-foreground">by %</span>
            </Button>
            <Button
              variant={offerType === 'REDUCE' ? 'default' : 'outline'}
              className="h-16 flex-col gap-1"
              onClick={() => setOfferType('REDUCE')}
            >
              <IndianRupee className="w-4 h-4" />
              <span className="text-xs">Reduce</span>
              <span className="text-[10px] text-muted-foreground">by ₹</span>
            </Button>
          </div>
          {offerType && (
            <div className="space-y-1">
              <label className="text-[10px] text-muted-foreground uppercase ml-1">
                {offerType === 'DISCOUNT' ? 'Discount Percentage' : 'Amount to Reduce'}
              </label>
              <Input
                type="number"
                placeholder={offerType === 'DISCOUNT' ? 'e.g. 10 for 10%' : 'e.g. 50 for ₹50'}
                value={offerValue}
                onChange={(e) => setOfferValue(e.target.value)}
                min="0"
                max={offerType === 'DISCOUNT' ? '100' : undefined}
              />
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          {offerType && (
            <Button variant="ghost" size="sm" onClick={() => { setOfferType(null); setOfferValue(''); setIsAddingOffer(false); }}>
              Remove
            </Button>
          )}
          <Button onClick={() => setIsAddingOffer(false)} disabled={!offerType || !offerValue}>
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {offerType && offerValue && (
      <span className="text-green-600 text-sm font-medium">
        -₹{(
          offerType === 'DISCOUNT'
            ? cart.reduce((sum, item) => sum + (parseFloat(item.price || 0) * item.quantity), 0) * (Math.min(parseFloat(offerValue), 100) / 100)
            : Math.min(parseFloat(offerValue), cart.reduce((sum, item) => sum + (parseFloat(item.price || 0) * item.quantity), 0))
        ).toFixed(2)}
      </span>
    )}
  </div>

  <div className="flex justify-between text-2xl font-bold text-primary">
    <span>Total</span>
    <span>₹{calculateTotal().toFixed(2)}</span>
  </div>
</div>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-12 text-sm font-bold gap-2 border-primary/20 hover:bg-primary/5 hover:border-primary/50 text-primary"
                onClick={() => handleCheckout(true)} // Print & Send
                disabled={isProcessing || cart.length === 0 || !customerPhone}
              >
                <Printer className="w-4 h-4" /> Print & Send
              </Button>
              <Button
                className="h-12 text-sm font-bold gap-2 shadow-lg shadow-primary/20"
                onClick={() => handleCheckout(false)} // Send Only
                disabled={isProcessing || cart.length === 0 || !customerPhone}
              >
                <Send className="w-4 h-4" /> Send Only
              </Button>
            </div>
          </footer>
        </aside>
      </main>
    </div>
  );
};

export default Checkout;
