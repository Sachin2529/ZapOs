# 💬 ZapOS - Chat with Your Business

![Banner](/images/banner.png)

**Manage your entire retail business right from WhatsApp. No app switching. No complicated dashboards. Just chat.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)
[![Node](https://img.shields.io/badge/Node-18+-339933.svg)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/Database-PGlite-orange.svg)](https://pglite.dev/)
[![WhatsApp Powered](https://img.shields.io/badge/Powered%20By-WhatsApp-25d366.svg)](https://www.whatsapp.com)

## 📱 What is ZapOS?

ZapOS is an **AI-powered stock management and point-of-sale system** designed specifically for retail business owners who want to manage everything directly from WhatsApp. Control your inventory, process sales, monitor stock levels, and send automatic receipts—all through WhatsApp conversations.

### Screenshots

![Dashboard](/images/application1.png)
![POS Interface](/images/application2.png)
![Analytics](/images/application3.png)

## ✨ Key Features

- **📞 Everything via WhatsApp**: Manage inventory, checkout customers, and send receipts directly from WhatsApp
- **🤖 AI-Powered Commands**: Use natural language like "Add 50 Maggi at ₹12" or "Sold 10 Coke 600ml"
- **💳 WhatsApp Checkout**: Process sales and automatically send billing receipts over WhatsApp
- **📊 Real-time Analytics**: Track daily revenue, profit margins, and low-stock alerts
- **🔄 Smart Inventory**: AI extracts product details from your messages
- **📈 Multi-Tab Billing**: Handle multiple customers simultaneously
- **🌐 Progressive Web App**: Works offline, installable on Android/iOS
- **🔐 Secure & Private**: Embedded database, runs entirely on your device

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- WhatsApp account for business integration
- (Optional) Android Studio for mobile build

### 1. Database Setup

**Zero-config required!** This project uses **PGlite**, an embedded PostgreSQL database that runs entirely on your device.

The database will be automatically initialized at `backend/data/` on the first run, pre-loaded with sample products.

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env
# Edit .env and add:
# - OPENROUTER_API_KEY (for AI natural language processing)
# - OPENAI_API_KEY (optional, for image analysis)
# - IMGBB_API_KEY (optional, for product images)
# - WhatsApp connection details

# Start server
npm start
# Server will run on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# App will run on http://localhost:5173
```

## 🎯 How It Works

### Manage Stock via WhatsApp

Send natural language messages to your ZapOS WhatsApp bot:

```
Owner: Add 50 Maggi 2-min at ₹12 cost, ₹20 selling
Bot: ✅ Added 50 units of Maggi 2-min (Cost: ₹12, Selling: ₹20)

Owner: Check stock Coca Cola
Bot: 📦 Coca Cola 600ml - Stock: 45 units

Owner: Low alert set Instant noodles to 10
Bot: ✅ Alert set for Instant noodles when stock falls below 10 units
```

### Process Sales & Send Receipts

```
Owner: Bill customer - +91 98765 43210 (phone number)
Bot: Add items to bill...

Owner: Add 2 Maggi, 1 Coke, 3 Chips
Bot: 📋 Bill Updated:
- Maggi 2-min × 2 = ₹40
- Coke 600ml × 1 = ₹50
- Chips × 3 = ₹75
TOTAL: ₹165

Owner: Complete payment
Bot: ✅ Receipt sent to customer +91 98765 43210 on WhatsApp
📊 Sale recorded & inventory updated
```

### Track Analytics

```
Owner: Show today's sales
Bot: 📊 TODAY'S SUMMARY
Revenue: ₹5,500
Profit: ₹1,200
Transactions: 25
⚠️ Low Stock Alert: Maggi (5 units)

Owner: Monthly report
Bot: 📈 MARCH 2026 REPORT
Total Revenue: ₹125,000
Total Profit: ₹28,500
Top Product: Coca Cola (500 units sold)
```

## 📁 Project Structure

```
stock/
├── frontend/                   # React 19 + Vite 7 PWA
│   ├── src/
│   │   ├── pages/             # Dashboard, POS, Inventory, Analytics
│   │   ├── components/        # UI components
│   │   └── lib/               # Utilities & API clients
│   └── package.json
│
├── backend/                    # Express 5 API + WhatsApp Bot
│   ├── controllers/           # Business logic
│   ├── services/
│   │   ├── whatsapp.service.js      # WhatsApp integration
│   │   ├── whatsapp-command.service.js  # Command processing
│   │   ├── ai.service.js            # Natural language processing
│   │   └── pdf-receipt.service.js   # Receipt generation
│   ├── models/                # PGlite database models
│   ├── routes/                # API endpoints
│   └── server.js              # Entry point
│
└── documentation/             # Detailed guides
```

## 🔧 Configuration

**Backend (`.env`):**

```env
# AI Processing
OPENROUTER_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here

# Image Hosting
IMGBB_API_KEY=your_key_here

# WhatsApp
WHATSAPP_PHONE_NUMBER=your_business_number
WHATSAPP_API_KEY=your_whatsapp_api_key
```

## 💡 Use Cases

- ✅ Small retail shops & kiosks
- ✅ Convenience stores
- ✅ Coffee & juice shops
- ✅ Pharmacy & medical stores
- ✅ Fashion boutiques
- ✅ Any business that runs on inventory

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for our development workflow and guidelines.

## 📚 Documentation

- Full developer documentation: See `documentation/` folder
- WhatsApp integration guide: [WHATSAPP-INTEGRATION.md](backend/WHATSAPP-INTEGRATION.md)
- Architecture details: [ARCHITECTURE.md](backend/ARCHITECTURE.md)

## 🐛 Support & Troubleshooting

For issues and troubleshooting:

1. Check existing issues on GitHub
2. Review [WHATSAPP-BOT-COMMANDS.md](backend/WHATSAPP-BOT-COMMANDS.md) for command syntax
3. See [WHATSAPP-INTEGRATION.md](backend/WHATSAPP-INTEGRATION.md) for setup help

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Made with ❤️ for small business owners who want to stay connected.**

_Run your business. Chat with your customers. Grow your sales. All from WhatsApp._
