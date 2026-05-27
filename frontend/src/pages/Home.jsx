import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Package, TrendingUp, History, ArrowRight, Wallet, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
//
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Home = () => {
  const { authFetch } = useAuth(); 
  const [stats, setStats] = useState({
    todaySales: 0,
    totalProducts: 0,
    lowStock: 0,
    totalRevenue: 0,
    todayTransactions: 0  
  });

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/reports/summary`);
      if (res.ok) {
        const json = await res.json();
        const data = json.data;
        setStats({
          todaySales: data.todaySales || 0,
          totalProducts: data.totalProducts || 0,
          lowStock: data.lowStockCount || 0,
          totalRevenue: data.totalRevenue || 0,
          todayTransactions: data.todayTransactions || 0  
        });
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 bg-background">
      <header>
        <h1 className="text-3xl font-bold tracking-tight mb-2 text-primary">DASHBOARD</h1>
        <p className="text-muted-foreground">Welcome to your retail management center.</p>
      </header>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-primary/10 rounded-lg"><Wallet className="w-5 h-5 text-primary" /></div>
            </div>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Today's Revenue</p>
            <h2 className="text-3xl font-bold mt-1">₹{stats.todaySales.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg"><Package className="w-5 h-5 text-blue-500" /></div>
            </div>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total Products</p>
            <h2 className="text-3xl font-bold mt-1">{stats.totalProducts}</h2>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-destructive/10 rounded-lg"><Activity className="w-5 h-5 text-destructive" /></div>
            </div>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Low Stock</p>
            <h2 className="text-3xl font-bold mt-1 text-destructive">{stats.lowStock}</h2>
          </CardContent>
        </Card>

        <Card className="bg-card">
  <CardContent className="p-6">
    <div className="flex items-center justify-between mb-4">
      <div className="p-2 bg-primary/10 rounded-lg"><ShoppingCart className="w-5 h-5 text-primary" /></div>
    </div>
    <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Today's Sales </p>
    <h2 className="text-3xl font-bold mt-1">{stats.todayTransactions}</h2>
  </CardContent>
</Card>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/checkout">
          <Card className="bg-card hover:bg-secondary/50 transition-all cursor-pointer group h-full">
            <CardHeader>
              <ShoppingCart className="w-10 h-10 text-primary mb-2 group-hover:scale-110 transition-transform" />
              <CardTitle className="text-2xl font-bold">START NEW SALE</CardTitle>
              <CardDescription>Open the POS terminal for a new customer checkout</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-primary font-bold gap-2">
                Launch Terminal <ArrowRight className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/inventory">
          <Card className="bg-card hover:bg-secondary/50 transition-all cursor-pointer group h-full">
            <CardHeader>
              <Package className="w-10 h-10 text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
              <CardTitle className="text-2xl font-bold">MANAGE STOCK</CardTitle>
              <CardDescription>Update inventory, scan barcodes, and manage SKUs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-blue-500 font-bold gap-2">
                Open Inventory <ArrowRight className="w-4 h-4" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="w-5 h-5" /> Quick Insights</CardTitle>
          </CardHeader>
          <CardContent className="h-64 flex items-center justify-center text-muted-foreground">
            <p>Visual charts and deeper insights available in the <Link to="/analytics" className="text-primary hover:underline">Analytics</Link> section.</p>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><History className="w-5 h-5" /> Recent Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground text-center py-20">
              No recent activity recorded.
            </div>
            <Link to="/history" className="block">
              <Button variant="outline" className="w-full">View Full History</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Home;
