const { Boom } = require("@hapi/boom");
const fs = require("fs");
const path = require("path");
const qrcode = require("qrcode-terminal");

// Baileys v7+ is ESM-only; dynamically import from CJS
let makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, downloadMediaMessage, fetchLatestWaWebVersion;
async function loadBaileys() {
  if (makeWASocket) return;
  const baileys = await import("@whiskeysockets/baileys");
  makeWASocket = baileys.default;
  useMultiFileAuthState = baileys.useMultiFileAuthState;
  DisconnectReason = baileys.DisconnectReason;
  Browsers = baileys.Browsers;
  downloadMediaMessage = baileys.downloadMediaMessage;
  fetchLatestWaWebVersion = baileys.fetchLatestWaWebVersion;
}

class BaileysWhatsAppService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.qrCode = null;
    this.isInitializing = false;
    this.onQRUpdate = null;
    this.onConnectionUpdate = null;
    this.authDir = path.join(__dirname, "..", "whatsapp-auth");
  }

  async initialize() {
    if (this.isInitializing) {
      console.log("📱 WhatsApp already initializing, skipping duplicate call");
      return;
    }
    if (this.isConnected && this.socket) {
      console.log("📱 WhatsApp already connected");
      return;
    }

    this.isInitializing = true;
    try {
      await loadBaileys();
      if (!fs.existsSync(this.authDir)) {
        fs.mkdirSync(this.authDir, { recursive: true });
      }

      const { state, saveCreds } = await useMultiFileAuthState(this.authDir);
      const { version, isLatest } = await fetchLatestWaWebVersion().catch(() => ({ 
        version: [2, 3000, 1015901307], 
        isLatest: false 
      }));
      console.log(`📱 Using WhatsApp version: ${version.join('.')} (Latest: ${isLatest})`);

      this.socket = makeWASocket({
        auth: state,
        version,
        printQRInTerminal: true,
        defaultQueryTimeoutMs: 60000,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        browser: Browsers.ubuntu("Chrome"),
        syncFullHistory: false,
        // Mark as dynamic so it doesn't try to fetch too much history
        getMessage: async (key) => {
          return { conversation: "ZapOs Bot" };
        }
      });

      // Handle credentials update
      this.socket.ev.on("creds.update", saveCreds);

      // Handle connection updates
      this.socket.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        // QR Code for pairing
        if (qr) {
          this.qrCode = qr;
          console.log("\n📱 QR Code Generated! Scan to connect WhatsApp");
          console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
          qrcode.generate(qr, { small: false }); // larger for easier terminal debugging
          console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

          if (this.onQRUpdate) {
            this.onQRUpdate(qr);
          }
        }

        // Connection status
        if (connection === "close") {
          const error = lastDisconnect?.error;
          const statusCode = error?.output?.statusCode || error?.code;
          const errorMessage = error?.message || "Unknown error";
          
          const shouldReconnect =
            error instanceof Boom
              ? statusCode !== DisconnectReason.loggedOut
              : true;

          console.log(
            `❌ WhatsApp connection closed. Status: ${statusCode}, Error: ${errorMessage}. Reconnecting: ${shouldReconnect}`
          );

          if (shouldReconnect) {
            this.socket = null;
            this.isInitializing = false;
            this.qrCode = null;
            
            // restartRequired = after QR scan, reconnect immediately
            const isRestartRequired = statusCode === DisconnectReason.restartRequired;
            
            // Use longer delay for general connection failures to avoid rate limiting
            let delay = isRestartRequired ? 0 : 5000;
            
            // If it's a connection failure (e.g. 408, 500), maybe wait even longer
            if (errorMessage.includes("Connection Failure") || statusCode === 500) {
              delay = 10000;
              console.log("⏳ Connection failure detected, waiting 10s before retry...");
            }

            setTimeout(() => this.initialize(), delay);
          } else {
            this.isConnected = false;
            this.qrCode = null;
            this.isInitializing = false;
          }
        } else if (connection === "open") {
          console.log("✅ WhatsApp Connected Successfully!");
          this.isConnected = true;
          this.qrCode = null;
          this.isInitializing = false;

          if (this.onConnectionUpdate) {
            this.onConnectionUpdate({ connected: true });
          }
        }
      });

      // Handle incoming messages
      this.socket.ev.on("messages.upsert", async ({ messages, type }) => {
        try {
          if (type !== "notify") return; // Only process notifications

          for (const msg of messages) {
            if (msg.key.fromMe) continue;

            let messageText =
              msg.message?.conversation ||
              msg.message?.extendedTextMessage?.text;

            const isAudio = Boolean(msg.message?.audioMessage || msg.message?.ptvMessage);

            // Skip if not a text message and not an audio message
            if (!messageText && !isAudio) continue;

            // Log raw JID for debugging
            const rawJid = msg.key.remoteJid;
            console.log(`🔍 Raw JID: "${rawJid}"`);

            // Extract phone number from JID (remove @s.whatsapp.net or @lid)
            let senderPhone = rawJid.replace(/@s\.whatsapp\.net$/, "").replace(/@lid$/, "");

            if (isAudio) {
              console.log(`🎙️ Received audio message from ${senderPhone}. Downloading and transcribing...`);
              try {
                // Download the media buffer locally
                const buffer = await downloadMediaMessage(
                  msg, 
                  'buffer', 
                  { }, 
                  { 
                    reuploadRequest: this.socket.updateMediaMessage 
                  }
                );
                
                const AIController = require('../controllers/ai.controller');
                // Pass buffer and typical WhatsApp PTT extension 'ogg' to transcribed helper
                messageText = await AIController.transcribeInternalBuffer(buffer, 'ogg');
                console.log(`🗣️ Transcribed WhatsApp audio to: "${messageText}"`);
                
                if (!messageText || !messageText.trim()) {
                  console.log(`⏭️ Transcription was empty, skipping.`);
                  continue; 
                }
              } catch (err) {
                console.error('❌ Failed to transcribe audio message', err);
                await this.sendMessage(senderPhone, '❌ Failed to process your voice message. Please try typing instead.');
                continue;
              }
            } else {
              console.log(`📩 Received text message from ${senderPhone}: ${messageText}`);
            }

            // Handle command
            const WhatsAppCommandHandler = require("./whatsapp-command.service");
            console.log(`🔍 Checking if ${senderPhone} is owner...`);
            const response = await WhatsAppCommandHandler.handleMessage(
              senderPhone,
              messageText,
            );

            console.log(
              `🤖 Command response:`,
              response ? "Has response" : "No response (not owner or invalid)",
            );

            // Send response if available
            if (response) {
              console.log(`📤 Sending response to ${senderPhone}...`);
              await this.sendMessage(senderPhone, response);
              console.log(`✅ Sent command response to ${senderPhone}`);
            } else {
              console.log(`⏭️ Skipping response (no message to send)`);
            }
          }
        } catch (error) {
          console.error("❌ Message handling error:", error);
        }
      });
    } catch (error) {
      console.error("WhatsApp initialization error:", error);
      this.isInitializing = false;
      throw error;
    }
  }

  // Send a text message
  async sendMessage(phoneNumber, message) {
    if (!this.isConnected || !this.socket) {
      throw new Error("WhatsApp not connected. Please scan QR code first.");
    }

    try {
      // Check if it's already a full JID
      let jid;
      if (
        phoneNumber.includes("@lid") ||
        phoneNumber.includes("@s.whatsapp.net")
      ) {
        // Already a complete JID, use as-is
        jid = phoneNumber;
        console.log(`📤 Sending to JID: ${jid}`);
      } else {
        // Check if this looks like a LID (15+ digits, not a standard phone)
        const digitsOnly = phoneNumber.replace(/\D/g, "");

        if (digitsOnly.length > 12) {
          // Likely a LID - add @lid suffix
          jid = `${phoneNumber}@lid`;
          console.log(`📤 Sending to LID: ${jid}`);
        } else {
          // Regular phone number - format and add suffix
          const formattedNumber = this.formatPhoneNumber(phoneNumber);
          jid = `${formattedNumber}@s.whatsapp.net`;
          console.log(`📤 Sending to phone: ${formattedNumber}@s.whatsapp.net`);
        }
      }

      // Send message
      const result = await this.socket.sendMessage(jid, { text: message });

      console.log(`✅ Message sent successfully to ${jid}`);
      return { success: true, messageId: result.key.id };
    } catch (error) {
      console.error("❌ Error sending message:", error);
      throw new Error("Failed to send WhatsApp message");
    }
  }

  // Send PDF document
  async sendDocument(phoneNumber, filePath, caption = "") {
    if (!this.isConnected || !this.socket) {
      throw new Error("WhatsApp not connected. Please scan QR code first.");
    }

    try {
      const fs = require("fs");

      // Check if file exists
      if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
      }

      // Format phone number to JID
      let jid;
      if (
        phoneNumber.includes("@lid") ||
        phoneNumber.includes("@s.whatsapp.net")
      ) {
        jid = phoneNumber;
      } else {
        const digitsOnly = phoneNumber.replace(/\D/g, "");
        if (digitsOnly.length > 12) {
          jid = `${phoneNumber}@lid`;
        } else {
          const formattedNumber = this.formatPhoneNumber(phoneNumber);
          jid = `${formattedNumber}@s.whatsapp.net`;
        }
      }

      // Read file
      const fileBuffer = fs.readFileSync(filePath);
      const fileName = require("path").basename(filePath);

      // Send document
      const result = await this.socket.sendMessage(jid, {
        document: fileBuffer,
        mimetype: "application/pdf",
        fileName: fileName,
        caption: caption || `📄 ${fileName}`,
      });

      console.log(`✅ PDF sent successfully to ${jid}`);
      return { success: true, messageId: result.key.id };
    } catch (error) {
      console.error("❌ Error sending PDF:", error);
      throw new Error("Failed to send PDF document");
    }
  }

  // Send receipt/bill to customer as PDF (optionally also to owner)
  async sendReceipt(phoneNumber, receiptData, opts = {}) {
    const PDFReceiptService = require("./pdf-receipt.service");
    const fs = require("fs");

    try {
      // Generate PDF
      const receiptsDir = PDFReceiptService.getReceiptsDir();
      const filename = PDFReceiptService.generateFilename(
        receiptData.invoiceNumber,
      );
      const pdfPath = require("path").join(receiptsDir, filename);

      await PDFReceiptService.generateReceipt(receiptData, pdfPath);

      // Send PDF to customer
      const customerCaption = `📋 *Invoice Receipt*\n\n*Invoice:* ${receiptData.invoiceNumber}\n*Total:* ₹${parseFloat(receiptData.total).toFixed(2)}\n\nThank you for your business!\n_Powered by ZapOs_`;

      const result = await this.sendDocument(phoneNumber, pdfPath, customerCaption);

      // Also send PDF to owner with alert caption
      const { alsoSendToOwner } = opts;
      if (alsoSendToOwner) {
        const ownerCaption = `🔔 *New Sale Invoice*\n\n*Invoice:* ${receiptData.invoiceNumber}\n*Total:* ₹${parseFloat(receiptData.total).toFixed(2)}\n*Customer:* ${receiptData.customerName || receiptData.customerPhone || "Walk-in"}\n\n_Powered by ZapOs_`;
        await this.sendDocument(alsoSendToOwner, pdfPath, ownerCaption);
        console.log("✅ Invoice PDF sent to owner");
      }

      // Clean up PDF after sending (keep for 1 hour)
      setTimeout(
        () => {
          try {
            if (fs.existsSync(pdfPath)) {
              fs.unlinkSync(pdfPath);
              console.log(`🗑️ Cleaned up receipt: ${filename}`);
            }
          } catch (error) {
            console.error("Error deleting receipt:", error);
          }
        },
        60 * 60 * 1000,
      );

      return result;
    } catch (error) {
      console.error("❌ Error sending receipt PDF:", error);
      throw error;
    }
  }

  // Format phone number to WhatsApp format
  formatPhoneNumber(phone) {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, "");

    // Add country code if not present (assuming India +91)
    if (!cleaned.startsWith("91")) {
      cleaned = "91" + cleaned;
    }

    return cleaned;
  }

  // Get connection status
  getStatus() {
    return {
      connected: this.isConnected,
      hasQR: !!this.qrCode,
      qr: this.qrCode,
    };
  }

  // Logout and clear session
  async logout() {
    try {
      if (this.socket) {
        await this.socket.logout();
      }

      // Delete auth directory
      if (fs.existsSync(this.authDir)) {
        fs.rmSync(this.authDir, { recursive: true, force: true });
      }

      this.isConnected = false;
      this.qrCode = null;
      this.isInitializing = false;
      this.socket = null;

      console.log("✅ WhatsApp logged out successfully");
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    }
  }

  // Check if session exists
  hasSession() {
    return (
      fs.existsSync(this.authDir) && fs.readdirSync(this.authDir).length > 0
    );
  }
}

// Create singleton instance
const whatsappService = new BaileysWhatsAppService();

module.exports = whatsappService;
