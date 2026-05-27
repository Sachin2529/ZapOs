import React, { useState, useEffect } from 'react';
import { Calendar, TrendingUp, DollarSign, Package, PieChart, Award } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Analytics = () => {
  const { authFetch } = useAuth();
  const [monthlyData, setMonthlyData] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [summary, setSummary] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      const [monthlyRes, topRes, summaryRes] = await Promise.all([
        authFetch(`${API_BASE}/api/reports/monthly`),
        authFetch(`${API_BASE}/api/reports/top-selling`),
        authFetch(`${API_BASE}/api/reports/summary`)
      ]);

      if (monthlyRes.ok) {
        const json = await monthlyRes.json();
        setMonthlyData(json.data || []);
      }
      if (topRes.ok) {
        const json = await topRes.json();
        setTopSelling(json.data || []);
      }
      if (summaryRes.ok) {
        const json = await summaryRes.json();
        setSummary(json.data || {});
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error('Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-6 overflow-hidden flex flex-col">
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
        <header className="mb-8 shrink-0">
          <h1 className="text-3xl font-bold text-primary tracking-tighter">ANALYTICS & INSIGHTS</h1>
          <p className="text-muted-foreground">Real-time business performance and profitability tracking</p>
        </header>

        {/* Global Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 shrink-0">
          <Card className="bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-muted-foreground uppercase text-[10px] font-bold tracking-widest flex justify-between">
                Cumulative Revenue <DollarSign className="w-3 h-3 text-emerald-500" />
              </CardDescription>
              <CardTitle className="text-3xl font-bold text-emerald-500">₹{summary.totalRevenue?.toLocaleString() || '0'}</CardTitle>
            </CardHeader>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-muted-foreground uppercase text-[10px] font-bold tracking-widest flex justify-between">
                Total Net Profit <TrendingUp className="w-3 h-3 text-primary" />
              </CardDescription>
              <CardTitle className="text-3xl font-bold text-primary">₹{summary.totalProfit?.toLocaleString() || '0'}</CardTitle>
            </CardHeader>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-muted-foreground uppercase text-[10px] font-bold tracking-widest flex justify-between">
                Today's Sales <Award className="w-3 h-3 text-blue-500" />
              </CardDescription>
              <CardTitle className="text-3xl font-bold text-blue-500">₹{summary.todaySales?.toLocaleString() || '0'}</CardTitle>
            </CardHeader>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="text-muted-foreground uppercase text-[10px] font-bold tracking-widest flex justify-between">
                Profit Margin <PieChart className="w-3 h-3 text-orange-500" />
              </CardDescription>
              <CardTitle className="text-3xl font-bold text-orange-500">
                {summary.totalRevenue > 0 ? ((summary.totalProfit / summary.totalRevenue) * 100).toFixed(1) : 0}%
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 overflow-hidden">
          {/* Top Selling Products */}
          <Card className="bg-card/50 lg:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="shrink-0 bg-card/30">
              <CardTitle className="text-lg flex items-center gap-2 tracking-tight">
                <Award className="w-5 h-5 text-primary" /> Top Fast Moving
              </CardTitle>
              <CardDescription>Best-performing SKUs by quantity sold</CardDescription>
            </CardHeader>
            <ScrollArea className="flex-1">
              <CardContent className="p-0">
                {topSelling.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 hover:bg-secondary/20 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs shrink-0">
                      #{idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm truncate">{item.product_name}</div>
                      <div className="text-xs text-muted-foreground">{item.total_quantity} units sold • ₹{parseFloat(item.total_revenue).toLocaleString()} Rev</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-emerald-500">+₹{parseFloat(item.total_profit).toLocaleString()}</div>
                      <div className="text-[10px] text-muted-foreground">Profit</div>
                    </div>
                  </div>
                ))}
                {topSelling.length === 0 && <div className="p-12 text-center text-muted-foreground text-sm">No sales data recorded yet</div>}
              </CardContent>
            </ScrollArea>
          </Card>

          {/* Monthly Trends */}
          <Card className="bg-card/50 lg:col-span-2 flex flex-col overflow-hidden">
            <CardHeader className="shrink-0 bg-card/30">
              <CardTitle className="text-lg flex items-center gap-2 tracking-tight">
                <Calendar className="w-5 h-5 text-blue-500" /> Revenue & Profit Trends
              </CardTitle>
              <CardDescription>Detailed monthly breakdown of operational performance</CardDescription>
            </CardHeader>
            <ScrollArea className="flex-1">
              <CardContent className="p-4 space-y-4">
                {monthlyData.map((item, index) => (
                  <div key={index} className="p-6 rounded-2xl bg-card hover:bg-secondary/20 transition-all">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <Badge variant="secondary" className="bg-blue-500/10 text-blue-400 mb-1">{item.month}</Badge>
                        <h3 className="text-2xl font-bold tracking-tighter">₹{parseFloat(item.revenue).toLocaleString()}</h3>
                        <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">{item.total_sales} TRANSACTIONS</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="text-right px-4">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Monthly Profit</p>
                          <p className="text-lg font-bold text-emerald-500">₹{parseFloat(item.profit).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Margin</p>
                          <p className="text-lg font-bold text-foreground">{((item.profit / item.revenue) * 100).toFixed(1)}%</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {monthlyData.length === 0 && <div className="p-20 text-center text-muted-foreground">No monthly data available</div>}
              </CardContent>
            </ScrollArea>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
