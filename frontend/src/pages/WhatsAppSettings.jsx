import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Smartphone,
  QrCode,
  CheckCircle,
  XCircle,
  Send,
  RefreshCw,
  LogOut,
  Loader2,
  MessageSquare,
  Shield,
  Bot,
  Cpu,
  Package,
  TrendingUp,
  ShoppingCart,
  Users,
  Zap,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const WhatsAppSettings = () => {
  const { authFetch } = useAuth();
  const [status, setStatus] = useState({
    connected: false,
    hasQR: false,
    hasSession: false
  });
  const [qrCode, setQrCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [testPhone, setTestPhone] = useState('');
  const [testMessage, setTestMessage] = useState('Hello! This is a test message from ZapOs - Your Smart Retail OS.');
  const [sending, setSending] = useState(false);
  const [ownerLid, setOwnerLid] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [savingOwner, setSavingOwner] = useState(false);
  const [pendingOTP, setPendingOTP] = useState(null);
  const qrPollRef = React.useRef(null);

  // Add log entry
  const addLog = (message, type = 'info') => {
    const newLog = {
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString('en-IN'),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50)); // Keep last 50 logs
  };

  // Check connection status
  const checkStatus = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/whatsapp/status`);
      const data = await response.json();

      if (data.success) {
        setStatus(data.data);

        if (data.data.connected) {
          addLog('WhatsApp is connected', 'success');
        }
      }
    } catch (error) {
      console.error('Status check error:', error);
      addLog('Failed to check status', 'error');
    }
  };

  // Start connection (generate QR)
  const handleConnect = async () => {
    try {
      setLoading(true);
      setQrCode(null);
      addLog('Initiating WhatsApp connection...', 'info');

      const response = await authFetch(`${API_BASE}/api/whatsapp/connect`, {
        method: 'POST'
      });

      const data = await response.json();

      if (data.success) {
        addLog('Connection started. Waiting for QR code...', 'success');
        toast.success('Generating QR code...');
        startQRPolling();
      } else {
        throw new Error(data.error?.message || 'Failed to start connection');
      }

    } catch (error) {
      console.error('Connect error:', error);
      addLog(`Connection failed: ${error.message}`, 'error');
      toast.error('Failed to start connection');
      setLoading(false);
    }
  };

  // Continuously poll for QR code and connection status
  const startQRPolling = () => {
    // Clear any existing poll
    if (qrPollRef.current) clearInterval(qrPollRef.current);

    let qrShownOnce = false;

    qrPollRef.current = setInterval(async () => {
      try {
        // First check if connected
        const statusRes = await authFetch(`${API_BASE}/api/whatsapp/status`);
        const statusData = await statusRes.json();

        if (statusData.success && statusData.data.connected) {
          setStatus(statusData.data);
          setQrCode(null);
          setLoading(false);
          addLog('✅ WhatsApp connected successfully!', 'success');
          toast.success('WhatsApp connected!');
          clearInterval(qrPollRef.current);
          return;
        }

        // Then check for QR
        const qrRes = await authFetch(`${API_BASE}/api/whatsapp/qr`);
        const qrData = await qrRes.json();

        if (qrData.success && qrData.data?.qr) {
          setQrCode(qrData.data.qr);
          setLoading(false);
          if (!qrShownOnce) {
            addLog('QR code ready. Scan with WhatsApp mobile app.', 'success');
            qrShownOnce = true;
          }
        }
      } catch (error) {
        console.error('QR poll error:', error);
      }
    }, 2000);

    // Stop polling after 3 minutes
    setTimeout(() => {
      clearInterval(qrPollRef.current);
      setLoading(false);
    }, 180000);
  };



  // Logout/Disconnect
  const handleLogout = async () => {
    try {
      addLog('Disconnecting WhatsApp...', 'info');

      const response = await authFetch(`${API_BASE}/api/whatsapp/logout`, {
        method: 'POST'
      });

      const data = await response.json();

      if (data.success) {
        setStatus({ connected: false, hasQR: false, hasSession: false });
        setQrCode(null);
        addLog('WhatsApp disconnected successfully', 'success');
        toast.success('WhatsApp disconnected');
      }
    } catch (error) {
      console.error('Logout error:', error);
      addLog(`Logout failed: ${error.message}`, 'error');
      toast.error('Failed to disconnect');
    }
  };

  // Send test message
  const handleSendTest = async () => {
    if (!testPhone || testPhone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    try {
      setSending(true);
      addLog(`Sending test message to ${testPhone}...`, 'info');

      const response = await authFetch(`${API_BASE}/api/whatsapp/send-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testPhone,
          message: testMessage
        })
      });

      const data = await response.json();

      if (data.success) {
        addLog(`✅ Test message sent to ${testPhone}`, 'success');
        toast.success('Test message sent!');
        setTestPhone('');
      } else {
        throw new Error(data.error?.message || 'Failed to send');
      }
    } catch (error) {
      console.error('Send error:', error);
      addLog(`Send failed: ${error.message}`, 'error');
      toast.error(error.message.includes('not connected')
        ? 'WhatsApp not connected. Please connect first.'
        : 'Failed to send message'
      );
    } finally {
      setSending(false);
    }
  };

  // Fetch owner settings (LID + phone)
  const fetchOwnerSettings = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/settings/owner-phone`);
      const data = await response.json();

      if (data.success && data.data) {
        setOwnerLid(data.data.ownerLid || '');
        setOwnerPhone(data.data.ownerPhone || '');
        if (data.data.ownerLid || data.data.ownerPhone) {
          addLog(`Owner loaded: LID ${data.data.ownerLid ? '✓' : '—'}, Phone ${data.data.ownerPhone ? '✓' : '—'}`, 'info');
        }
      }
    } catch (error) {
      console.error('Fetch owner settings error:', error);
    }
  };

  // Save owner (LID required, phone optional)
  const handleSaveOwner = async () => {
    const lidTrimmed = ownerLid?.trim() || '';
    if (!lidTrimmed || lidTrimmed.replace(/\D/g, '').length < 10) {
      toast.error('Please enter a valid Owner LID (e.g. from WhatsApp: send LID to get yours)');
      return;
    }

    try {
      setSavingOwner(true);
      addLog('Saving owner mobile...', 'info');

      const response = await authFetch(`${API_BASE}/api/settings/owner-phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lid: lidTrimmed,
          phone: ownerPhone?.trim() || undefined
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Owner mobile saved! You can now receive sale alerts.');
        addLog(`✅ Owner LID set`, 'success');
      } else {
        throw new Error(data.error?.message || 'Failed to save');
      }
    } catch (error) {
      console.error('Save owner error:', error);
      addLog(`Failed to save: ${error.message}`, 'error');
      toast.error('Failed to save owner');
    } finally {
      setSavingOwner(false);
    }
  };

  // Fetch pending OTP
  const fetchPendingOTP = async () => {
    try {
      const response = await authFetch(`${API_BASE}/api/settings/pending-otp`);
      const data = await response.json();

      if (data.success && data.data.hasPending) {
        setPendingOTP(data.data);
      } else {
        setPendingOTP(null);
      }
    } catch (error) {
      console.error('Fetch pending OTP error:', error);
    }
  };

  // Initialize
  useEffect(() => {
    const init = async () => {
      await checkStatus();
      fetchOwnerSettings();
      fetchPendingOTP();
      addLog('WhatsApp Settings loaded', 'info');
    };
    init();

    // Refresh status every 30 seconds
    const statusInterval = setInterval(checkStatus, 30000);

    // Poll for pending OTP every 3 seconds
    const otpInterval = setInterval(fetchPendingOTP, 3000);

    return () => {
      clearInterval(statusInterval);
      clearInterval(otpInterval);
      if (qrPollRef.current) clearInterval(qrPollRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <Smartphone className="w-8 h-8 text-primary" />
            WhatsApp Settings
          </h1>
          <p className="text-muted-foreground">
            Connect your WhatsApp to automatically send receipts to customers
          </p>
        </header>

        {/* OTP Display - Show when pending OTP exists */}
        {pendingOTP && pendingOTP.otp && (
          <Card className={`mb-6 ${pendingOTP.type === 'reset' ? 'bg-destructive/10' : 'bg-primary/10'}`}>
            <CardHeader>
              <CardTitle className={`flex items-center gap-2 ${pendingOTP.type === 'reset' ? 'text-destructive' : 'text-primary'}`}>
                <Shield className="w-6 h-6" />
                {pendingOTP.type === 'reset' ? 'Reset OTP Verification' : 'Setup OTP Verification'}
              </CardTitle>
              <CardDescription className={pendingOTP.type === 'reset' ? 'text-destructive' : 'text-primary'}>
                {pendingOTP.type === 'reset'
                  ? '⚠️ Someone is attempting to reset the system'
                  : 'An owner is setting up their WhatsApp access'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* OTP Display */}
                <div className={`bg-card p-6 rounded-lg text-center`}>
                  <p className="text-sm text-muted-foreground mb-2">
                    {pendingOTP.type === 'reset' ? 'Reset OTP Code' : 'Setup OTP Code'}
                  </p>
                  <div className={`text-5xl font-bold tracking-widest font-mono ${pendingOTP.type === 'reset' ? 'text-destructive' : 'text-primary'}`}>
                    {pendingOTP.otp}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Valid for 5 minutes
                  </p>
                </div>

                {/* Instructions */}
                <div className={`bg-card p-4 rounded-lg space-y-2`}>
                  {pendingOTP.type === 'setup' && (
                    <p className="font-semibold text-primary">
                      📱 Phone Number: {pendingOTP.phone}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {pendingOTP.type === 'reset'
                      ? 'The requester should send this command via WhatsApp:'
                      : 'The owner should send this command via WhatsApp:'}
                  </p>
                  <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded font-mono text-sm">
                    {pendingOTP.type === 'reset'
                      ? `RESET ${pendingOTP.otp}`
                      : `SETUP ${pendingOTP.phone} ${pendingOTP.otp}`}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {pendingOTP.type === 'reset'
                      ? '⚠️ This will clear all owner data'
                      : '⚠️ Do not share this OTP with anyone else'}
                  </p>
                </div>

                {/* Timer */}
                {pendingOTP.expiresAt && (
                  <div className="text-center text-sm text-muted-foreground">
                    Expires at: {new Date(pendingOTP.expiresAt).toLocaleTimeString('en-IN')}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Connection Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Connection Status</span>
                <Badge variant={status.connected ? 'default' : 'secondary'}>
                  {status.connected ? (
                    <><CheckCircle className="w-3 h-3 mr-1" /> Connected</>
                  ) : (
                    <><XCircle className="w-3 h-3 mr-1" /> Disconnected</>
                  )}
                </Badge>
              </CardTitle>
              <CardDescription>
                {status.connected
                  ? 'Your WhatsApp is connected and ready to send messages'
                  : 'Connect your WhatsApp account to enable auto-sending'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {status.connected ? (
                <>
                  <div className="bg-primary/10 p-4 rounded-lg">
                    <div className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-primary mt-0.5" />
                      <div>
                        <p className="font-semibold text-primary">
                          WhatsApp Connected
                        </p>
                        <p className="text-sm text-primary mt-1">
                          Receipts will be automatically sent to customers after checkout
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={checkStatus}
                      variant="outline"
                      className="flex-1"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh Status
                    </Button>
                    <Button
                      onClick={handleLogout}
                      variant="destructive"
                      className="flex-1"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Disconnect
                    </Button>
                  </div>
                </>
              ) : qrCode ? (
                <>
                  <div className="flex flex-col items-center gap-4">
                    <QrCode className="w-12 h-12 text-primary" />
                    <p className="text-center text-sm font-medium">
                      Scan this QR code with WhatsApp
                    </p>
                    <div className="bg-white p-4 rounded-lg">
                      <img
                        src={qrCode}
                        alt="WhatsApp QR Code"
                        className="w-64 h-64"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground text-center">
                      Open WhatsApp → Settings → Linked Devices → Link a Device
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      Connect your WhatsApp account to enable automatic receipt delivery.
                      Once connected, bills will be sent directly to customers via WhatsApp.
                    </p>
                  </div>

                  <Button
                    onClick={handleConnect}
                    className="w-full"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating QR Code...
                      </>
                    ) : (
                      <>
                        <Smartphone className="w-4 h-4 mr-2" />
                        Connect WhatsApp
                      </>
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Test Message */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Send Test Message
              </CardTitle>
              <CardDescription>
                Test WhatsApp connection by sending a message
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Phone Number
                </label>
                <Input
                  type="tel"
                  placeholder="9876543210"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  disabled={!status.connected}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter 10-digit mobile number
                </p>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Message
                </label>
                <Textarea
                  className="min-h-[100px]"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  disabled={!status.connected}
                  placeholder="Enter test message..."
                />
              </div>

              <Button
                onClick={handleSendTest}
                className="w-full"
                disabled={!status.connected || sending || !testPhone}
              >
                {sending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Test Message
                  </>
                )}
              </Button>

              {!status.connected && (
                <p className="text-xs text-muted-foreground text-center">
                  Connect WhatsApp first to send messages
                </p>
              )}
            </CardContent>
          </Card>

          {/* Setup Owner Mobile Card */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Setup Owner Mobile
              </CardTitle>
              <CardDescription>
                Enter your WhatsApp LID to receive sale alerts and use bot commands. Send <span className="font-mono font-semibold">LID</span> to the WhatsApp bot to get your LID.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Owner LID <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="text"
                    placeholder="193295372308564"
                    value={ownerLid}
                    onChange={(e) => setOwnerLid(e.target.value)}
                    disabled={savingOwner}
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Get yours: send LID to your WhatsApp bot
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Owner Phone <span className="text-muted-foreground">(optional)</span>
                  </label>
                  <Input
                    type="tel"
                    placeholder="9876543210"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    disabled={savingOwner}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    For reference / extra details
                  </p>
                </div>

                <div className="flex items-end">
                  <Button
                    onClick={handleSaveOwner}
                    className="w-full"
                    disabled={savingOwner || !ownerLid?.trim()}
                  >
                    {savingOwner ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Save Owner
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {status.connected && (ownerLid || ownerPhone) && (
                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg space-y-4">
                  <div className="flex items-center gap-2 text-primary font-semibold">
                    <MessageSquare className="w-4 h-4" />
                    <span>Bot Commands</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {['HELP', 'SALES', 'TODAY', 'ANALYTICS', 'STOCK', 'LOW'].map((cmd) => (
                      <div key={cmd} className="bg-background border border-border px-3 py-2 rounded text-xs font-mono text-center shadow-sm">
                        {cmd}
                      </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-muted-foreground text-center">
                    Send any of these commands to your WhatsApp to get instant reports.
                  </p>
                </div>
              )}

              {!status.connected && (
                <p className="text-sm text-muted-foreground text-center py-2">
                  Connect WhatsApp first to enable bot commands
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Logs */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Activity Logs</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLogs([])}
              >
                Clear
              </Button>
            </CardTitle>
            <CardDescription>
              Real-time logs of WhatsApp connection and message activity
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No logs yet. Activity will appear here.
                </p>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground min-w-[70px]">
                      {log.timestamp}
                    </span>
                    <span className={`text-sm flex-1 ${log.type === 'error' ? 'text-destructive' :
                      log.type === 'success' ? 'text-primary' :
                        'text-foreground'
                      }`}>
                      {log.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── AI Agent Capabilities ── */}
      <div className="mt-6 space-y-4">
        <header className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold">ZapOs AI Agent</h2>
            <p className="text-sm text-muted-foreground">Intelligent POS automation — powered by Ollama (local & private)</p>
          </div>
          <a href="/ai-chat" className="ml-auto">
            <button className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 hover:bg-primary/5 px-3 py-1.5 rounded-lg transition-colors font-medium">
              Open AI Chat <ExternalLink className="w-3 h-3" />
            </button>
          </a>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

          {/* Tool: Business Summary */}
          <Card className="border-emerald-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                Business Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>Returns today's total revenue, number of sales, and a quick stock health snapshot.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Give me today's business summary&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Inventory */}
          <Card className="border-blue-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center">
                  <Package className="w-3.5 h-3.5 text-blue-600" />
                </div>
                Inventory Management
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>List all products, current stock levels, prices, and categories. Filter by name, category, or status.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Show full inventory&quot; / &quot;Find Lays Masala&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Low Stock */}
          <Card className="border-orange-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center">
                  <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
                </div>
                Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>Identifies products below their minimum stock threshold so you can reorder proactively.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Which items are running low?&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Sales */}
          <Card className="border-violet-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-violet-50 border border-violet-200 flex items-center justify-center">
                  <ShoppingCart className="w-3.5 h-3.5 text-violet-600" />
                </div>
                Sales Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>Retrieves recent transactions, daily totals, revenue trends, and sale-level details by period.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Show me today's sales&quot; / &quot;Revenue this week&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Customers */}
          <Card className="border-pink-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-pink-50 border border-pink-200 flex items-center justify-center">
                  <Users className="w-3.5 h-3.5 text-pink-600" />
                </div>
                Customer Intelligence
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>Lists customers ranked by total spending, visit frequency, or recency. Great for loyalty insights.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Who are my top 10 customers?&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Stock Update */}
          <Card className="border-amber-200/60">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                </div>
                Live Stock Updates
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-1.5">
              <p>The AI can add or remove units from any product's stock in real time by name. No UI needed.</p>
              <div className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">&quot;Add 50 units of Lays Masala&quot;</div>
            </CardContent>
          </Card>

          {/* Tool: Top Products */}
          <Card className="border-indigo-200/60 md:col-span-2 xl:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-indigo-600" />
                </div>
                Top Products & Agentic Chaining
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <p>Identify best sellers by period, quantity, or revenue. The AI can also <strong>chain multiple tools in a single response</strong> — e.g., summarise revenue AND flag low stock in one reply.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {['"What were our top 5 sellers last month?"', '"Low stock + today revenue?"', '"Add 100 units of Kurkure then show inventory"'].map((ex, i) => (
                  <div key={i} className="bg-muted/50 rounded-md px-2 py-1.5 font-mono text-[11px]">{ex}</div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ollama Setup */}
        <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Cpu className="w-4 h-4 text-primary" />
              Ollama Setup
              <Badge variant="outline" className="ml-auto text-[10px] font-bold text-emerald-600 border-emerald-200 bg-emerald-50">Local & Private</Badge>
            </CardTitle>
            <CardDescription>The AI runs fully on your machine — no data leaves your network.</CardDescription>
          </CardHeader>
          <CardContent className="text-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { step: '1', label: 'Install Ollama', cmd: 'ollama.com/download' },
                { step: '2', label: 'Start the server', cmd: 'ollama serve' },
                { step: '3', label: 'Pull the model', cmd: 'ollama pull qwen3:4b' },
              ].map(({ step, label, cmd }) => (
                <div key={step} className="flex items-start gap-3 p-3 bg-background rounded-lg border border-border/60">
                  <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shrink-0">{step}</span>
                  <div>
                    <p className="font-semibold text-foreground mb-1">{label}</p>
                    <code className="font-mono text-[11px] text-primary">{cmd}</code>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-muted-foreground">
              Model is configurable via <code className="font-mono text-[11px] bg-muted px-1 rounded">OLLAMA_MODEL</code> in your <code className="font-mono text-[11px] bg-muted px-1 rounded">.env</code>. Default: <code className="font-mono text-[11px] bg-muted px-1 rounded">qwen3:4b</code>.
            </p>
          </CardContent>
        </Card>
      </div>

    </div>
  );
};

export default WhatsAppSettings;
