const SettingsModel = require('../models/settings.model');
const SaleModel = require('../models/sale.model');
const ProductModel = require('../models/product.model');
const AIService = require('./ai.service');

// ─── Per-owner AI session state ───────────────────────────────────────────
// Map<lid, { history: [], lastActivity: timestamp }>
const aiSessions = new Map();
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [lid, session] of aiSessions.entries()) {
    if (now - session.lastActivity > SESSION_TIMEOUT_MS) {
      aiSessions.delete(lid);
      console.log(`⏰ AI session expired for ${lid}`);
    }
  }
}
setInterval(cleanupExpiredSessions, 5 * 60 * 1000); // Run cleanup every 5 min

class WhatsAppCommandHandler {
  // Handle incoming messages
  static async handleMessage(from, message) {
    try {
      console.log(`🎯 Command Handler: Processing message from ${from}`);
      
      const trimmedMessage = message.trim();
      const upperMessage = trimmedMessage.toUpperCase();

      // ── /start — begin AI chat session ──
      if (upperMessage === '/START' || upperMessage === 'START') {
        // Must be owner to start an AI session
        const isOwner = await SettingsModel.isOwner(from);
        if (!isOwner) {
          return `❌ You must be the registered owner to use the AI assistant.\n\nSend *LID* to get your ID, then set it up in Settings.`;
        }
        aiSessions.set(from, { history: [], lastActivity: Date.now() });
        console.log(`🤖 AI session started for ${from}`);
        return [
          `🤖 *ZapOs AI Session Started!*`,
          `You’re now chatting with your POS AI assistant.`,
          ``,
          `Ask me anything about your business:`,
          `• “What’s today’s revenue?”`,
          `• “Which items are low on stock?”`,
          `• “Add 50 units of Lays Masala”`,
          `• “Top 5 products this month”`,
          ``,
          `Send */bye* to end the session.`,
        ].join('\n');
      }

      // ── /bye — end AI chat session ──
      if (upperMessage === '/BYE' || upperMessage === 'BYE') {
        if (aiSessions.has(from)) {
          const session = aiSessions.get(from);
          const msgCount = Math.floor(session.history.length / 2);
          aiSessions.delete(from);
          console.log(`👋 AI session ended for ${from}`);
          return `👋 *AI Session Ended*\n\nChat closed (${msgCount} exchange${msgCount !== 1 ? 's' : ''}). Your data is always safe.\n\nSend */start* anytime to open a new session.`;
        }
        return `ℹ️ No active AI session. Send */start* to begin one.`;
      }

      // ── Route to AI if session is active ──
      if (aiSessions.has(from)) {
        const session = aiSessions.get(from);
        session.lastActivity = Date.now();
        console.log(`🤖 Routing to AI for ${from}: "${trimmedMessage.slice(0, 60)}…"`);

        try {
          const result = await AIService.chatWithPOS(trimmedMessage, session.history);
          // Update conversation history (keep last 20 messages = 10 exchanges)
          session.history.push({ role: 'user', content: trimmedMessage });
          session.history.push({ role: 'assistant', content: result.reply });
          if (session.history.length > 20) session.history = session.history.slice(-20);

          let reply = result.reply || 'Done.';
          // Append tool usage summary if any tools were called
          if (result.toolsUsed?.length > 0) {
            const toolNames = result.toolsUsed.map(t => t.tool.replace(/_/g, ' ')).join(', ');
            reply += `\n\n_🔧 Used: ${toolNames}_`;
          }
          return reply;
        } catch (aiErr) {
          console.error('❌ AI error in WhatsApp session:', aiErr.message);
          if (aiErr.message === 'OLLAMA_OFFLINE') {
            return `⚠️ *AI Offline*\n\nOllama is not running on the server. Ask the admin to run:\n\`ollama serve\`\n\nSend */bye* to exit the AI session.`;
          }
          if (aiErr.message === 'MODEL_NOT_FOUND') {
            return `⚠️ *Model Not Found*\n\nRun \`ollama pull qwen3:4b\` on the server.\n\nSend */bye* to exit.`;
          }
          return `❌ AI error: ${aiErr.message}\n\nSend */bye* to exit the session or try again.`;
        }
      }

      // ── LID command (everyone) ──
      if (upperMessage === 'LID') {
        console.log(`📋 LID request from ${from}`);
        return `📋 *YOUR WHATSAPP LID*\n\nYour WhatsApp Local ID is:\n\n\`${from}\`\n\nThis is your unique WhatsApp identifier for this session.`;
      }
      
      // Check for SETUP command with OTP
      if (upperMessage.startsWith('SETUP ')) {
        const parts = trimmedMessage.substring(6).trim().split(' ');
        const phone = parts[0];
        const otp = parts[1]; // Optional OTP
        
        console.log(`🔧 SETUP command detected. Phone: ${phone}, OTP: ${otp ? 'provided' : 'not provided'}, From: ${from}`);
        
        // Check if setup is already done (LID or phone)
        const existingOwnerLid = await SettingsModel.getOwnerLid();
        const existingOwnerPhone = await SettingsModel.getOwnerPhone();
        if (existingOwnerLid || existingOwnerPhone) {
          console.log(`❌ Setup already completed by another user`);
          return `❌ *SETUP DENIED*\n\nOwner has already been configured for this system.\n\nIf you're the owner and need to change your number, please contact support.`;
        }
        
        if (!otp) {
          // First step: Generate and store OTP
          if (phone.length >= 10) {
            const generatedOTP = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
            
            // Store pending setup with OTP
            await SettingsModel.set('pending_setup_phone', phone);
            await SettingsModel.set('pending_setup_lid', from);
            await SettingsModel.set('pending_setup_otp', generatedOTP);
            await SettingsModel.set('pending_setup_timestamp', Date.now().toString());
            
            console.log(`✅ OTP generated for ${phone}: ${generatedOTP}`);
            
            return `🔐 *OTP VERIFICATION REQUIRED*\n\nAn OTP has been generated and displayed on the WhatsApp Settings page.\n\nTo complete setup, send:\n\n*SETUP ${phone} <OTP>*\n\nReplace <OTP> with the 6-digit code shown on screen.\n\n⏱️ OTP expires in 5 minutes.`;
          } else {
            return `❌ Invalid phone number.\n\nUsage: *SETUP 7094296432*\n\nThis will generate an OTP for verification.`;
          }
        } else {
          // Second step: Verify OTP and complete setup
          const storedOTP = await SettingsModel.get('pending_setup_otp');
          const storedPhone = await SettingsModel.get('pending_setup_phone');
          const storedLID = await SettingsModel.get('pending_setup_lid');
          const timestamp = await SettingsModel.get('pending_setup_timestamp');
          
          if (!storedOTP || !storedPhone) {
            return `❌ *NO PENDING SETUP*\n\nPlease first send:\n*SETUP ${phone}*\n\nto generate an OTP.`;
          }
          
          // Check OTP expiry (5 minutes)
          const now = Date.now();
          const setupTime = parseInt(timestamp?.value || '0');
          if (now - setupTime > 5 * 60 * 1000) {
            // Clear expired setup
            await SettingsModel.delete('pending_setup_phone');
            await SettingsModel.delete('pending_setup_lid');
            await SettingsModel.delete('pending_setup_otp');
            await SettingsModel.delete('pending_setup_timestamp');
            
            return `❌ *OTP EXPIRED*\n\nThe OTP has expired. Please start over:\n\n*SETUP ${phone}*`;
          }
          
          // Verify OTP matches
          if (otp !== storedOTP.value) {
            return `❌ *INVALID OTP*\n\nThe OTP you entered is incorrect.\n\nPlease check the code on the WhatsApp Settings page and try again:\n\n*SETUP ${phone} <correct_OTP>*`;
          }
          
          // Verify LID matches
          if (from !== storedLID.value) {
            return `❌ *VERIFICATION FAILED*\n\nThe setup must be completed from the same WhatsApp account.\n\nPlease use the same device that requested the OTP.`;
          }
          
          // All checks passed - complete setup
          await SettingsModel.setOwnerPhone(storedPhone.value);
          await SettingsModel.set('owner_lid', from);
          
          // Clear pending setup
          await SettingsModel.delete('pending_setup_phone');
          await SettingsModel.delete('pending_setup_lid');
          await SettingsModel.delete('pending_setup_otp');
          await SettingsModel.delete('pending_setup_timestamp');
          
          console.log(`✅ Owner setup complete! Phone: ${storedPhone.value}, LID: ${from}`);
          return `✅ *SETUP COMPLETE!*\n\nYour phone ${storedPhone.value} has been linked to this WhatsApp account.\n\nYou can now use all bot commands:\n• HELP\n• SALES\n• TODAY\n• ANALYTICS\n• STOCK\n• LOW\n• RESET\n\nYou'll also receive sale notifications! 🔔`;
        }
      }
      
      // Check if sender is owner
      const isOwner = await SettingsModel.isOwner(from);
      console.log(`👤 Is owner check: ${isOwner ? 'YES' : 'NO'}`);
      
      // RESET command - available to everyone with OTP
      if (trimmedMessage.toUpperCase().startsWith('RESET')) {
        const parts = trimmedMessage.trim().split(' ');
        const otp = parts[1]; // Optional OTP
        
        console.log(`🔄 RESET command detected. OTP: ${otp ? 'provided' : 'not provided'}, From: ${from}`);
        
        if (!otp) {
          // First step: Generate OTP and notify current owner
          const currentOwnerPhone = await SettingsModel.getOwnerPhone();
          const currentOwnerLid = await SettingsModel.get('owner_lid');
          
          if (!currentOwnerPhone) {
            return `❌ *NO OWNER CONFIGURED*\n\nThere is no current owner to reset.\n\nUse *SETUP <phone>* to set up a new owner.`;
          }
          
          // Generate OTP
          const generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
          
          // Store pending reset
          await SettingsModel.set('pending_reset_otp', generatedOTP);
          await SettingsModel.set('pending_reset_requester', from);
          await SettingsModel.set('pending_reset_timestamp', Date.now().toString());
          
          console.log(`✅ RESET OTP generated: ${generatedOTP}`);
          
          // Send OTP to current owner via WhatsApp if connected
          if (currentOwnerLid && currentOwnerLid.value) {
            const baileysWhatsApp = require('./baileys-whatsapp.service');
            const baileysStatus = baileysWhatsApp.getStatus();
            
            if (baileysStatus.connected) {
              try {
                const ownerMessage = `⚠️ *RESET REQUEST RECEIVED*\n\nSomeone is attempting to reset the system.\n\n🔐 *OTP Code:* ${generatedOTP}\n\nIf this was NOT you, ignore this message.\n\nTo approve the reset, the requester must enter this OTP.\n\n⏱️ OTP expires in 5 minutes.`;
                await baileysWhatsApp.sendMessage(currentOwnerLid.value, ownerMessage);
                console.log(`✅ Reset OTP sent to current owner`);
              } catch (error) {
                console.error('Failed to send OTP to owner:', error);
              }
            }
          }
          
          return `🔐 *RESET OTP REQUIRED*\n\nA reset OTP has been:\n• Sent to the current owner's WhatsApp\n• Displayed on the WhatsApp Settings page\n\nTo complete reset, send:\n\n*RESET <OTP>*\n\nReplace <OTP> with the 6-digit code.\n\n⏱️ OTP expires in 5 minutes.`;
        } else {
          // Second step: Verify OTP and complete reset
          const storedOTP = await SettingsModel.get('pending_reset_otp');
          const requester = await SettingsModel.get('pending_reset_requester');
          const timestamp = await SettingsModel.get('pending_reset_timestamp');
          
          if (!storedOTP) {
            return `❌ *NO PENDING RESET*\n\nPlease first send:\n*RESET*\n\nto generate an OTP.`;
          }
          
          // Check OTP expiry (5 minutes)
          const now = Date.now();
          const resetTime = parseInt(timestamp?.value || '0');
          if (now - resetTime > 5 * 60 * 1000) {
            // Clear expired reset
            await SettingsModel.delete('pending_reset_otp');
            await SettingsModel.delete('pending_reset_requester');
            await SettingsModel.delete('pending_reset_timestamp');
            
            return `❌ *OTP EXPIRED*\n\nThe OTP has expired. Please start over:\n\n*RESET*`;
          }
          
          // Verify OTP matches
          if (otp !== storedOTP.value) {
            return `❌ *INVALID OTP*\n\nThe OTP you entered is incorrect.\n\nPlease check the code and try again:\n\n*RESET <correct_OTP>*`;
          }
          
          // Verify requester matches
          if (from !== requester.value) {
            return `❌ *VERIFICATION FAILED*\n\nThe reset must be completed by the same user who requested it.`;
          }
          
          // All checks passed - complete reset
          await SettingsModel.delete('owner_phone');
          await SettingsModel.delete('owner_lid');
          await SettingsModel.delete('pending_reset_otp');
          await SettingsModel.delete('pending_reset_requester');
          await SettingsModel.delete('pending_reset_timestamp');
          
          console.log(`✅ System reset complete by ${from}`);
          return `✅ *SYSTEM RESET COMPLETE!*\n\nAll owner data has been cleared.\n\n⚠️ *IMPORTANT:* You must now disconnect and reconnect WhatsApp:\n\n1. Go to WhatsApp Settings page\n2. Click "Disconnect"\n3. New person scans QR code\n4. New person sends: SETUP theirphone\n\n*Anyone can now become the new owner.*`;
        }
      }
      
      if (!isOwner) {
        console.log(`❌ Not owner - sending welcome message to ${from}`);
        // Not owner, send welcome message
        return `👋 *Welcome to Stock Management Bot!*\n\nThis is an automated business management system.\n\nFor inquiries, please contact the shop owner directly.\n\nThank you! 🙏`;
      }

      // Parse command
      const command = message.trim().toUpperCase();
      console.log(`📝 Command received: "${command}"`);

      // Route to appropriate handler
      switch (command) {
        case 'HELP':
        case 'H':
          console.log('✅ Executing HELP command');
          return this.handleHelp();
        
        case 'SALES':
        case 'S':
          console.log('✅ Executing SALES command');
          return this.handleSales();
        
        case 'TODAY':
        case 'T':
          console.log('✅ Executing TODAY command');
          return this.handleToday();
        
        case 'ANALYTICS':
        case 'A':
          console.log('✅ Executing ANALYTICS command');
          return this.handleAnalytics();
        
        case 'STOCK':
        case 'ST':
          console.log('✅ Executing STOCK command');
          return this.handleStock();
        
        case 'LOW':
        case 'L':
          console.log('✅ Executing LOW command');
          return this.handleLowStock();
        
        default:
          console.log('❓ Unknown command');
          return this.handleUnknown();
      }
    } catch (error) {
      console.error('❌ Command handler error:', error);
      return `❌ Error processing command: ${error.message}`;
    }
  }

  // HELP command
  static handleHelp() {
    return `📱 *WHATSAPP BOT COMMANDS*

Available commands:
━━━━━━━━━━━━━━━━━━

🤖 *AI ASSISTANT*
*/start*
Start an AI chat session (ask anything!)

*/bye*
End the AI chat session

━━━━━━━━━━━━━━━━━━

📊 *QUICK REPORTS*

*HELP* or *H*
Get this help message

*SALES* or *S*
View recent sales (last 10)

*TODAY* or *T*
Today's sales summary

*ANALYTICS* or *A*
Business analytics overview

*STOCK* or *ST*
Current stock summary

*LOW* or *L*
Low stock alerts

*RESET*
Reset system for new owner
(Clears all data - use carefully!)

━━━━━━━━━━━━━━━━━━
Send */start* to chat with your AI! 🤖`;
  }

  // SALES command - Recent sales
  static async handleSales() {
    try {
      const sales = await SaleModel.findRecent(10);
      
      if (!sales || sales.length === 0) {
        return `📊 *RECENT SALES*\n\nNo sales recorded yet.`;
      }

      let response = `📊 *RECENT SALES* (Last 10)\n━━━━━━━━━━━━━━━━━━\n\n`;
      
      sales.forEach((sale, index) => {
        const items = typeof sale.items_json === 'string' 
          ? JSON.parse(sale.items_json) 
          : sale.items_json;
        
        response += `${index + 1}. *₹${parseFloat(sale.total_amount).toFixed(2)}*\n`;
        response += `   ${sale.customer_name || sale.customer_phone || 'Customer'}\n`;
        response += `   ${items.length} item(s) • ${sale.payment_mode}\n`;
        response += `   ${new Date(sale.created_at).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        })}\n\n`;
      });

      const total = sales.reduce((sum, s) => sum + parseFloat(s.total_amount), 0);
      response += `━━━━━━━━━━━━━━━━━━\n*Total: ₹${total.toFixed(2)}*`;
      
      return response;
    } catch (error) {
      return `❌ Error fetching sales: ${error.message}`;
    }
  }

  // TODAY command - Today's summary
  static async handleToday() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const sales = await SaleModel.findByDateRange(
        today.toISOString(),
        tomorrow.toISOString()
      );

      if (!sales || sales.length === 0) {
        return `📅 *TODAY'S SALES*\n\nNo sales yet today.`;
      }

      const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total_amount), 0);
      const totalItems = sales.reduce((sum, s) => {
        const items = typeof s.items_json === 'string' ? JSON.parse(s.items_json) : s.items_json;
        return sum + items.reduce((iSum, item) => iSum + item.quantity, 0);
      }, 0);

      let response = `📅 *TODAY'S SALES SUMMARY*\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;
      response += `💰 *Revenue:* ₹${totalRevenue.toFixed(2)}\n`;
      response += `🛒 *Transactions:* ${sales.length}\n`;
      response += `📦 *Items Sold:* ${totalItems}\n`;
      response += `💳 *Avg Sale:* ₹${(totalRevenue / sales.length).toFixed(2)}\n\n`;
      
      // Payment mode breakdown
      const paymentModes = {};
      sales.forEach(sale => {
        paymentModes[sale.payment_mode] = (paymentModes[sale.payment_mode] || 0) + parseFloat(sale.total_amount);
      });
      
      response += `*Payment Breakdown:*\n`;
      Object.entries(paymentModes).forEach(([mode, amount]) => {
        response += `  ${mode}: ₹${amount.toFixed(2)}\n`;
      });

      return response;
    } catch (error) {
      return `❌ Error fetching today's data: ${error.message}`;
    }
  }

  // ANALYTICS command
  static async handleAnalytics() {
    try {
      // Get last 30 days data
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const sales = await SaleModel.findByDateRange(
        thirtyDaysAgo.toISOString(),
        new Date().toISOString()
      );

      if (!sales || sales.length === 0) {
        return `📊 *ANALYTICS* (Last 30 Days)\n\nNo data available.`;
      }

      const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total_amount), 0);
      const avgSale = totalRevenue / sales.length;

      // Top selling products
      const productSales = {};
      sales.forEach(sale => {
        const items = typeof sale.items_json === 'string' ? JSON.parse(sale.items_json) : sale.items_json;
        items.forEach(item => {
          if (!productSales[item.name]) {
            productSales[item.name] = { quantity: 0, revenue: 0 };
          }
          productSales[item.name].quantity += item.quantity;
          productSales[item.name].revenue += item.quantity * parseFloat(item.price);
        });
      });

      const topProducts = Object.entries(productSales)
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .slice(0, 5);

      let response = `📊 *ANALYTICS* (Last 30 Days)\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;
      response += `💰 *Total Revenue:* ₹${totalRevenue.toFixed(2)}\n`;
      response += `🛒 *Total Sales:* ${sales.length}\n`;
      response += `💳 *Avg Sale:* ₹${avgSale.toFixed(2)}\n`;
      response += `📈 *Daily Avg:* ₹${(totalRevenue / 30).toFixed(2)}\n\n`;
      
      response += `*Top 5 Products:*\n`;
      topProducts.forEach(([name, data], index) => {
        response += `${index + 1}. ${name}\n`;
        response += `   ${data.quantity} units • ₹${data.revenue.toFixed(2)}\n`;
      });

      return response;
    } catch (error) {
      return `❌ Error fetching analytics: ${error.message}`;
    }
  }

  // STOCK command
  static async handleStock() {
    try {
      const products = await ProductModel.findAll();
      
      if (!products || products.length === 0) {
        return `📦 *STOCK SUMMARY*\n\nNo products in inventory.`;
      }

      const totalProducts = products.length;
      const totalStockValue = products.reduce((sum, p) => 
        sum + (p.stock_quantity * parseFloat(p.price)), 0
      );
      const lowStockCount = products.filter(p => 
        p.stock_quantity < (p.min_stock_threshold || 10)
      ).length;

      let response = `📦 *STOCK SUMMARY*\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;
      response += `📊 *Total Products:* ${totalProducts}\n`;
      response += `💰 *Stock Value:* ₹${totalStockValue.toFixed(2)}\n`;
      response += `⚠️ *Low Stock Items:* ${lowStockCount}\n\n`;

      // Top 5 by stock value
      const topByValue = [...products]
        .sort((a, b) => (b.stock_quantity * parseFloat(b.price)) - (a.stock_quantity * parseFloat(a.price)))
        .slice(0, 5);

      response += `*Top Stock (by value):*\n`;
      topByValue.forEach((product, index) => {
        const value = product.stock_quantity * parseFloat(product.price);
        response += `${index + 1}. ${product.name}\n`;
        response += `   ${product.stock_quantity} units • ₹${value.toFixed(2)}\n`;
      });

      return response;
    } catch (error) {
      return `❌ Error fetching stock: ${error.message}`;
    }
  }

  // LOW command - Low stock alerts
  static async handleLowStock() {
    try {
      const lowStockProducts = await ProductModel.findLowStock();
      
      if (!lowStockProducts || lowStockProducts.length === 0) {
        return `✅ *LOW STOCK ALERTS*\n\nAll products are well-stocked!`;
      }

      let response = `⚠️ *LOW STOCK ALERTS* (${lowStockProducts.length})\n`;
      response += `━━━━━━━━━━━━━━━━━━\n\n`;

      lowStockProducts.forEach((product, index) => {
        response += `${index + 1}. *${product.name}*\n`;
        response += `   Stock: ${product.stock_quantity} (Min: ${product.min_stock_threshold || 10})\n`;
        response += `   Price: ₹${parseFloat(product.price).toFixed(2)}\n\n`;
      });

      response += `*Action Required:* Restock these items soon!`;

      return response;
    } catch (error) {
      return `❌ Error fetching low stock: ${error.message}`;
    }
  }

  // Unknown command
  static handleUnknown() {
    return `❓ *Unknown Command*\n\nSend *HELP* to see available commands.`;
  }

  // RESET command - Reset system for new owner
  static async handleReset(currentOwnerLid) {
    try {
      console.log(`🔄 Reset request from ${currentOwnerLid}`);
      
      // Delete all owner settings
      await SettingsModel.delete('owner_phone');
      await SettingsModel.delete('owner_lid');
      
      console.log(`✅ System reset complete`);
      
      return `✅ *SYSTEM RESET COMPLETE!*\n\nAll owner data has been cleared.\n\n⚠️ *IMPORTANT:* You must now disconnect and reconnect WhatsApp:\n\n1. Go to WhatsApp Settings page\n2. Click "Disconnect"  
3. New person scans QR code\n4. New person sends: SETUP theirphone\n\n*You will no longer have access to this bot.*`;
      
    } catch (error) {
      console.error('❌ Reset error:', error);
      return `❌ Error resetting system: ${error.message}`;
    }
  }

  // Generate sale notification
  static generateSaleNotification(saleData) {
    const { cart, total, customerName, customerPhone, invoiceNumber } = saleData;
    
    let message = `🔔 *NEW SALE ALERT!*\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;
    message += `💰 *Amount:* ₹${parseFloat(total).toFixed(2)}\n`;
    message += `👤 *Customer:* ${customerName || customerPhone || 'Walk-in'}\n`;
    message += `📞 *Phone:* ${customerPhone || 'N/A'}\n`;
    message += `📝 *Invoice:* ${invoiceNumber}\n\n`;
    
    message += `*Items:*\n`;
    cart.forEach((item, index) => {
      message += `${index + 1}. ${item.name} × ${item.quantity}\n`;
      message += `   ₹${parseFloat(item.price).toFixed(2)} each = ₹${(item.quantity * parseFloat(item.price)).toFixed(2)}\n`;
    });
    
    message += `\n━━━━━━━━━━━━━━━━━━\n`;
    message += `⏰ ${new Date().toLocaleString('en-IN')}`;

    return message;
  }
}

module.exports = WhatsAppCommandHandler;
