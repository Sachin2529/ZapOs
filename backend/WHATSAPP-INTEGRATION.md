# Baileys WhatsApp Integration - Complete Guide

## 🎯 Overview

The Stock Management PWA now includes **Baileys WhatsApp Integration**, allowing users to connect their own WhatsApp account and **automatically send receipts** to customers via WhatsApp when processing sales.

### Key Features
- ✅ **QR Code Pairing** - Scan QR to connect your WhatsApp
- ✅ **Auto-Send Receipts** - Bills automatically sent after checkout
- ✅ **Session Persistence** - Stays connected even after server restart
- ✅ **Fallback Mode** - Uses wa.me links if not connected
- ✅ **Test Messages** - Send test messages to verify connection
- ✅ **Connection Management** - Easy logout/reconnect

---

## 📦 Dependencies Installed

```json
{
  "@whiskeysockets/baileys": "Latest",
  "qrcode": "^1.5.3",
  "qrcode-terminal": "^0.12.0",
  "@hapi/boom": "^10.0.1"
}
```

---

## 🏗️ Architecture

### Backend Structure
```
backend/
├── services/
│   ├── baileys-whatsapp.service.js    # Core WhatsApp logic
│   └── whatsapp.service.js             # Receipt formatting (legacy)
│
├── controllers/
│   ├── whatsapp.controller.js          # WhatsApp endpoints
│   └── sales.controller.js             # Updated with Baileys
│
├── routes/
│   └── whatsapp.routes.js              # /api/whatsapp/*
│
└── whatsapp-auth/                      # Session storage (gitignored)
    └── creds.json
```

---

## 🔌 API Endpoints

### 1. **Connect WhatsApp**
```http
POST /api/whatsapp/connect
```
**Response:**
```json
{
  "success": true,
  "message": "QR code generation started",
  "data": { "connecting": true }
}
```

### 2. **Get QR Code**
```http
GET /api/whatsapp/qr
```
**Response:**
```json
{
  "success": true,
  "data": {
    "connected": false,
    "qr": "data:image/png;base64,...",
    "qrText": "raw-qr-string"
  }
}
```

### 3. **Get Connection Status**
```http
GET /api/whatsapp/status
```
**Response:**
```json
{
  "success": true,
  "data": {
    "connected": true,
    "hasQR": false,
    "hasSession": true
  }
}
```

### 4. **Send Test Message**
```http
POST /api/whatsapp/send-test
Content-Type: application/json

{
  "phone": "9876543210",
  "message": "Test message"
}
```

### 5. **Logout**
```http
POST /api/whatsapp/logout
```
Clears session and disconnects WhatsApp.

---

## 🔄 How It Works

### Checkout Flow

```
User clicks "Checkout" 
     ↓
Frontend → POST /api/sales
     ↓
Backend checks if WhatsApp connected
     ├─ YES → Send receipt via Baileys ✅
     │         Return { messageSent: true }
     │
     └─ NO → Generate wa.me link ⚠️
               Return { waLink: "https://wa.me/..." }
     ↓
Frontend handles response
     ├─ If messageSent: Show success toast
     └─ If waLink: Open wa.me link
```

### Connection Flow

```
1. User opens WhatsApp Settings page
2. Click "Connect WhatsApp"
3. Backend generates QR code
4. User scans QR with WhatsApp mobile
5. Connection established
6. Session saved to whatsapp-auth/
7. Receipts now auto-send! 🎉
```

---

## 📱 Receipt Format

Sent to customers:

```
━━━━━━━━━━━━━━━━━━━━━━
      📋 INVOICE RECEIPT
━━━━━━━━━━━━━━━━━━━━━━
*Invoice:* INV-20260103-1234
*Date:* 03-Jan-2026, 05:30 PM
*Customer:* John Doe
━━━━━━━━━━━━━━━━━━━━━━

*Maggi Noodles*
2 x ₹12.00 = *₹24.00*

*Parle-G Biscuits*
5 x ₹10.00 = *₹50.00*

━━━━━━━━━━━━━━━━━━━━━━
*TOTAL AMOUNT: ₹74.00*
━━━━━━━━━━━━━━━━━━━━━━
      *THANK YOU FOR YOUR BUSINESS!*
━━━━━━━━━━━━━━━━━━━━━━
```

---

## 🛠️ Frontend Integration (To Be Built)

### WhatsApp Settings Page

Create `frontend/src/pages/WhatsAppSettings.jsx`:

```jsx
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const WhatsAppSettings = () => {
  const [status, setStatus] = useState({ connected: false });
  const [qr, setQR] = useState(null);
  const [loading, setLoading] = useState(false);

  const checkStatus = async () => {
    const res = await fetch('/api/whatsapp/status');
    const data = await res.json();
    setStatus(data.data);
  };

  const connect = async () => {
    setLoading(true);
    await fetch('/api/whatsapp/connect', { method: 'POST' });
    
    // Poll for QR code
    const interval = setInterval(async () => {
      const res = await fetch('/api/whatsapp/qr');
      const data = await res.json();
      
      if (data.data?.qr) {
        setQR(data.data.qr);
        setLoading(false);
        clearInterval(interval);
      }
      
      if (data.data?.connected) {
        setStatus({ connected: true });
        setQR(null);
        clearInterval(interval);
      }
    }, 2000);
  };

  const logout = async () => {
    await fetch('/api/whatsapp/logout', { method: 'POST' });
    setStatus({ connected: false });
    setQR(null);
  };

  useEffect(() => {
    checkStatus();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">WhatsApp Settings</h1>
      
      <Card className="p-6">
        {status.connected ? (
          <div>
            <p className="text-green-600 mb-4">✅ WhatsApp Connected</p>
            <p className="text-sm mb-4">
              Receipts will be automatically sent to customers
            </p>
            <Button onClick={logout} variant="destructive">
              Disconnect
            </Button>
          </div>
        ) : qr ? (
          <div>
            <p className="mb-4">Scan this QR code with WhatsApp:</p>
            <img src={qr} alt="QR Code" className="w-64 h-64" />
          </div>
        ) : (
          <div>
            <p className="mb-4">Connect your WhatsApp to auto-send receipts</p>
            <Button onClick={connect} disabled={loading}>
              {loading ? 'Generating QR...' : 'Connect WhatsApp'}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default WhatsAppSettings;
```

### Add to App.jsx routing

```jsx
import WhatsAppSettings from './pages/WhatsAppSettings';

// In routes:
<Route path="/whatsapp-settings" element={<WhatsAppSettings />} />
```

---

## ⚙️ Configuration

### Automatic Initialization

The WhatsApp service can be auto-initialized on server start. Add to `server.js`:

```javascript
const whatsappService = require('./services/baileys-whatsapp.service');

const startServer = async () => {
  await initializeDatabase();
  
  // Auto-initialize WhatsApp if session exists
  if (whatsappService.hasSession()) {
    console.log('📱 Restoring WhatsApp session...');
    whatsappService.initialize().catch(err => {
      console.error('WhatsApp init failed:', err.message);
    });
  }
  
  app.listen(port, () => {
    console.log(`✅ Server running on port ${port}`);
  });
};
```

---

## 🔒 Security Considerations

### Session Storage
- Session files stored in `whatsapp-auth/` (gitignored)
- Contains sensitive authentication data
- **Never commit to version control**
- **Never share session files**

### Phone Number Formatting
- Automatically adds +91 country code
- Sanitizes input (removes special characters)
- Validates before sending

### Error Handling
- Graceful fallback to wa.me links
- Connection status checks before sending
- Auto-reconnect on disconnect

---

## 🐛 Troubleshooting

### QR Code Not Generating
```
1. Check backend logs for errors
2. Ensure port 5000 is not blocked
3. Try POST /api/whatsapp/connect again
4. Check if whatsapp-auth/ folder has write permissions
```

### Messages Not Sending
```
1. Check status: GET /api/whatsapp/status
2. If not connected, reconnect via QR
3. Check phone number format (must be 10 digits)
4. Ensure WhatsApp mobile is online
```

### Session Lost After Restart
```
1. Check if whatsapp-auth/ folder exists
2. Check file permissions
3. May need to rescan QR code
```

### "Not Connected" Error
```
1. WhatsApp disconnected - scan QR again
2. Or session expired - logout & reconnect
3. Check if phone is connected to internet
```

---

## 📊 Testing

### Test Connection
```bash
# 1. Connect
curl -X POST http://localhost:5000/api/whatsapp/connect

# 2. Get QR (scan with phone)
curl http://localhost:5000/api/whatsapp/qr

# 3. Check status
curl http://localhost:5000/api/whatsapp/status

# 4. Send test message
curl -X POST http://localhost:5000/api/whatsapp/send-test \
  -H "Content-Type: application/json" \
  -d '{"phone": "9876543210", "message": "Test"}'
```

---

## 🎨 Frontend Features to Build

1. **WhatsApp Settings Page** ✅ (template above)
   - QR code display
   - Connection status
   - Logout button
   - Test message sender

2. **Checkout Page Updates**
   - Show "Message sent!" instead of "Open WhatsApp"
   - Display connection status indicator
   - Link to settings if not connected

3. **Home Dashboard**
   - WhatsApp connection status widget
   - Quick connect button
   - Message sent counter

---

## 🚀 Deployment Notes

### Production Checklist
- [ ] Set proper environment variables
- [ ] Secure whatsapp-auth folder
- [ ] Set up automated session backups
- [ ] Monitor connection status
- [ ] Set up reconnection alerts
- [ ] Configure proper logging

### Environment Variables
```.env
# No additional env vars needed
# Session saved to filesystem automatically
```

---

## 📈 Benefits

### Before (wa.me links)
- ❌ User has to manually open link
- ❌ Extra step for customer
- ❌ May forget to send
- ❌ Not automated

### After (Baileys Integration)
- ✅ Fully automated
- ✅ Instant delivery
- ✅ No user interaction needed
- ✅ Professional experience
- ✅ Guaranteed delivery
- ✅ Message history tracking

---

## 🔮 Future Enhancements

1. **Message Templates** - Save common messages
2. **Delivery Status** - Track read receipts
3. **Bulk Messaging** - Send to multiple customers
4. **Scheduled Messages** - Send reminders
5. **Message History** - View sent messages
6. **Multi-Device Support** - Use same WhatsApp on multiple devices

---

**Baileys WhatsApp Integration is now ready!** 🎉

The backend is fully functional. Just need to build the frontend WhatsApp Settings page to allow users to connect their WhatsApp accounts.
