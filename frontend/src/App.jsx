import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  History,
  Settings,
  Menu,
  TrendingUp,
  AlertTriangle,
  Wifi,
  WifiOff,
  Users,
  Bot,
  FlaskConical,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import LogoDark from './assets/brand/transparent-16-9-black.png';

// Auth
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import SuperAdmin from './pages/SuperAdmin';

// Pages
import Home from './pages/Home';
import Inventory from './pages/Inventory';
import Checkout from './pages/Checkout';
import HistoryPage from './pages/History';
import Analytics from './pages/Analytics';
import StockItems from './pages/StockItems';
import Customers from './pages/Customers';
import SettingsPage from './pages/WhatsAppSettings';
import AiChat from './pages/AiChat';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ProtectedRoute = ({ children, roles }) => {
  const { role } = useAuth();
  if (roles && !roles.includes(role)) return <Navigate to="/" />;
  return children;
};

const Sidebar = ({ setOpen, whatsappStatus }) => {
  const location = useLocation();
  const { role, user, logout } = useAuth();

  const allMenuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['owner', 'employee'] },
    { name: 'Checkout POS', path: '/checkout', icon: ShoppingCart, roles: ['owner', 'employee'] },
    { name: 'Inventory', path: '/inventory', icon: Package, roles: ['owner', 'employee'] },
    { name: 'Stock Items', path: '/stock-items', icon: FlaskConical, roles: ['owner'] },
    { name: 'Customers', path: '/customers', icon: Users, roles: ['owner'] },
    { name: 'Analytics', path: '/analytics', icon: TrendingUp, roles: ['owner'] },
    { name: 'History', path: '/history', icon: History, roles: ['owner'] },
    { name: 'AI Assistant', path: '/ai-chat', icon: Bot, roles: ['owner'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['owner'] },
  ];

  const menuItems = allMenuItems.filter(item => item.roles.includes(role));

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="p-6">
        <img src={LogoDark} alt="" className='h-8 w-auto' />
        <p className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">Chat With Your Business</p>
      </div>
      <ScrollArea className="flex-1 px-3">
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setOpen?.(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === item.path
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </Link>
          ))}
        </nav>
      </ScrollArea>

      {/* Sidebar Footer */}
      <div className="p-4 space-y-3">
        {/* WhatsApp Status */}
        <div className="flex items-center gap-2 text-xs">
          {whatsappStatus?.connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-green-500" />
              <span className="text-green-500 font-medium">WhatsApp Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-orange-500" />
              <span className="text-orange-500 font-medium">WhatsApp Offline</span>
            </>
          )}
        </div>
        {whatsappStatus?.hasQR && !whatsappStatus?.connected && (
          <p className="text-[10px] text-muted-foreground">Scan QR in Settings</p>
        )}

        {/* User Info */}
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium px-1">
          {role === 'owner'
            ? `👑 ${user?.name || 'Owner'}`
            : `🛒 ${user?.name || 'Employee'}`}
        </div>

        {/* Logout */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-destructive"
          onClick={() => { setOpen?.(false); logout(); }}
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </Button>
      </div>
    </div>
  );
};
// Add this small component before AppContent
const SuperAdminLogout = () => {
  const { logout } = useAuth();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="gap-2 text-xs text-muted-foreground hover:text-destructive"
      onClick={logout}
    >
      <LogOut className="w-3.5 h-3.5" /> Logout
    </Button>
  );
};

function AppContent() {
  const { role, user, loading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pendingOTP, setPendingOTP] = useState(null);
  const [whatsappStatus, setWhatsappStatus] = useState({ connected: false, hasQR: false });
  const [hasShownDisconnectToast, setHasShownDisconnectToast] = useState(false);
  const [hasShownConnectToast, setHasShownConnectToast] = useState(false);
  const whatsappStatusRef = React.useRef({ connected: false, hasQR: false });

  // Force light mode on mount
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('dark');
    root.classList.add('light');
    localStorage.setItem('theme', 'light');
  }, []);

  useEffect(() => {
    fetchPendingOTP();
    fetchWhatsAppStatus();

    const otpInterval = setInterval(fetchPendingOTP, 30000);
    const waInterval = setInterval(fetchWhatsAppStatus, 15000);

    return () => {
      clearInterval(otpInterval);
      clearInterval(waInterval);
    };
  }, []);

  const fetchPendingOTP = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/settings/pending-otp`);
      if (response.ok) {
        const json = await response.json();
        setPendingOTP(json.data);
      }
    } catch (error) {
      console.error('Fetch pending OTP error:', error);
    }
  };

  const fetchWhatsAppStatus = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/whatsapp/status`);
      if (response.ok) {
        const json = await response.json();
        const newStatus = json.data || { connected: false, hasQR: false };

        const prevStatus = whatsappStatusRef.current;
        if (prevStatus.connected !== newStatus.connected) {
          if (newStatus.connected && !hasShownConnectToast) {
            toast.success('WhatsApp Connected!', {
              description: 'Receipts will be sent automatically',
              duration: 4000
            });
            setHasShownConnectToast(true);
            setHasShownDisconnectToast(false);
          } else if (!newStatus.connected && !hasShownDisconnectToast) {
            toast.warning('⚠️ WhatsApp Disconnected', {
              description: 'Using fallback mode. Go to Settings to reconnect.',
              duration: 6000
            });
            setHasShownDisconnectToast(true);
            setHasShownConnectToast(false);
          }
        }

        whatsappStatusRef.current = newStatus;
        setWhatsappStatus(newStatus);
      }
    } catch (error) {
      console.error('Fetch WhatsApp status error:', error);
    }
  };

  // Wait for localStorage to load
  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-muted-foreground text-sm animate-pulse">Loading...</div>
    </div>
  );

  // Not logged in
  if (!role) return <Login />;

  // Super Admin gets their own panel
  // Super Admin gets their own panel
if (role === 'superadmin') return (
  <Router>
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="border-b px-6 py-3 flex items-center justify-between bg-card">
        <img src={LogoDark} className="h-7 w-auto" alt="" />
        <SuperAdminLogout />  {/* ← just use the component directly */}
      </div>
      <SuperAdmin />
      <Toaster closeButton position="top-right" richColors theme="light" />
    </div>
  </Router>
);
  // Owner or Employee
  return (
    <Router>
      <div className="flex h-screen bg-background text-foreground font-sans selection:bg-primary/30">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-64 shrink-0 border-r">
          <Sidebar whatsappStatus={whatsappStatus} />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
          {/* Mobile Header */}
          <header className="lg:hidden h-14 border-b flex items-center justify-between px-4 bg-card/50 backdrop-blur-md">
            <img src={LogoDark} className='h-6 w-auto' alt="" />
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64 bg-card">
                <Sidebar setOpen={setIsMobileMenuOpen} whatsappStatus={whatsappStatus} />
              </SheetContent>
            </Sheet>
          </header>

          <main className="flex-1 overflow-hidden flex flex-col bg-background">
            <Routes>
              <Route path="/ai-chat" element={
                <ProtectedRoute roles={['owner']}><AiChat /></ProtectedRoute>
              } />
              <Route path="/*" element={
                <div className="flex-1 overflow-auto p-4 md:p-6">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/inventory" element={<Inventory />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/stock-items" element={
                      <ProtectedRoute roles={['owner']}><StockItems /></ProtectedRoute>
                    } />
                    <Route path="/customers" element={
                      <ProtectedRoute roles={['owner']}><Customers /></ProtectedRoute>
                    } />
                    <Route path="/history" element={
                      <ProtectedRoute roles={['owner']}><HistoryPage /></ProtectedRoute>
                    } />
                    <Route path="/analytics" element={
                      <ProtectedRoute roles={['owner']}><Analytics /></ProtectedRoute>
                    } />
                    <Route path="/settings" element={
                      <ProtectedRoute roles={['owner']}><SettingsPage /></ProtectedRoute>
                    } />
                  </Routes>
                </div>
              } />
            </Routes>
          </main>
        </div>

        {/* OTP Toast Notification */}
        {pendingOTP?.hasPending && (
          <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-card border-primary/50 p-4 rounded-xl shadow-2xl flex items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-full">
                <AlertTriangle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest leading-none mb-1">
                  {pendingOTP.type === 'setup' ? 'Setup OTP' : 'Reset OTP'}
                </p>
                <p className="text-2xl font-black text-foreground font-mono tracking-tighter">{pendingOTP.otp}</p>
                {pendingOTP.phone && (
                  <p className="text-[9px] text-muted-foreground mt-1">For: {pendingOTP.phone}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <Toaster closeButton position="top-right" richColors theme="light" />
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;