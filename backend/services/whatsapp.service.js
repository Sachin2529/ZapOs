class WhatsAppService {
  // Generate formatted receipt for WhatsApp
  static generateReceipt(sale) {
    const { cart, phone, total, customerName, invoiceNumber, paymentMode } = sale;
    
    const itemRows = cart.map(item =>
      `• ${item.name}\n  ${item.quantity} ${item.unit || 'pcs'} x ₹${item.price} = ₹${(item.quantity * item.price).toFixed(2)}`
    ).join('\n');

    const receiptMessage = `*ZapOs RETAIL*
━━━━━━━━━━━━━━━
*INVOICE:* ${invoiceNumber || 'N/A'}
*DATE:* ${new Date().toLocaleString('en-IN')}
*BILL TO:* ${customerName || phone}
━━━━━━━━━━━━━━━
${itemRows}
━━━━━━━━━━━━━━━
*TOTAL: ₹${parseFloat(total).toFixed(2)}*
*PAYMENT:* ${paymentMode || 'CASH'}
━━━━━━━━━━━━━━━
_Thank you for shopping!_
_Powered by ZapOs - Ask your business, it answers_`;

    return receiptMessage;
  }

  // Generate WhatsApp deep link
  static generateLink(phone, message) {
    // Remove any non-digit characters from phone
    const cleanPhone = phone.replace(/\D/g, '');
    
    // Ensure phone has country code
    const formattedPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
    
    return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
  }

  // Generate invoice number
  static generateInvoiceNumber() {
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
    const randomNum = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `INV-${dateStr}-${randomNum}`;
  }
}

module.exports = WhatsAppService;
