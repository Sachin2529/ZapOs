const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFReceiptService {
  /**
   * Generate a professional PDF receipt
   * @param {Object} receiptData - Receipt data
   * @param {string} outputPath - Path to save the PDF
   * @returns {Promise<string>} - Path to the generated PDF
   */
  static async generateReceipt(receiptData, outputPath) {
    return new Promise((resolve, reject) => {
      try {
        const { cart, total, customerName, customerPhone, invoiceNumber, paymentMode, date } = receiptData;
        
        // Create PDF document (A4 Size)
        const doc = new PDFDocument({ size: 'A4', margin: 50 });
        const writeStream = fs.createWriteStream(outputPath);
        
        doc.pipe(writeStream);

        // Header - ZapOs Logo
        const logoPath = path.join(__dirname, '..', '..', 'frontend', 'src', 'assets', 'brand', 'transparent-16-9-black.png');
        
        try {
          if (fs.existsSync(logoPath)) {
            // Add logo image (984x204 pixels = ~4.82:1 aspect ratio)
            // Using 150px width for better visibility
            doc.image(logoPath, 50, 45, { width: 150, height: 31 });
          } else {
            // Fallback to text if logo not found
            doc.fontSize(28).font('Helvetica-Bold').fillColor('#3B82F6').text('ZapOs', 50, 50);
            doc.fontSize(10).font('Helvetica').fillColor('#6B7280').text('Ask your business, it answers', 50, 85);
          }
        } catch (error) {
          console.error('Error loading logo:', error);
          // Fallback to text
          doc.fontSize(28).font('Helvetica-Bold').fillColor('#3B82F6').text('ZapOs', 50, 50);
          doc.fontSize(10).font('Helvetica').fillColor('#6B7280').text('Ask your business, it answers', 50, 85);
        }
        
        // Invoice Title
        doc.fontSize(20).font('Helvetica-Bold').fillColor('#111827').text('INVOICE', 400, 50, { align: 'right' });
        doc.fontSize(10).font('Helvetica').fillColor('#6B7280').text(`#${invoiceNumber}`, 400, 75, { align: 'right' });
        
        // Horizontal line
        doc.moveTo(50, 125).lineTo(545, 125).strokeColor('#E5E7EB').stroke();
        
        // Bill To Section
        doc.fontSize(12).font('Helvetica-Bold').fillColor('#111827').text('BILL TO:', 50, 130);
        doc.fontSize(10).font('Helvetica').fillColor('#374151')
          .text(customerName || 'Customer', 50, 150)
          .text(customerPhone, 50, 165);
        
        // Invoice Details
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111827').text('Invoice Date:', 400, 130, { align: 'right' });
        doc.font('Helvetica').fillColor('#374151').text(date || new Date().toLocaleDateString('en-IN'), 400, 145, { align: 'right' });
        
        doc.font('Helvetica-Bold').fillColor('#111827').text('Payment Mode:', 400, 165, { align: 'right' });
        doc.font('Helvetica').fillColor('#374151').text(paymentMode || 'CASH', 400, 180, { align: 'right' });
        
        // Items Table Header
        const tableTop = 220;
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111827');
        doc.text('ITEM', 50, tableTop);
        doc.text('QTY', 300, tableTop, { width: 50, align: 'center' });
        doc.text('PRICE', 370, tableTop, { width: 80, align: 'right' });
        doc.text('AMOUNT', 470, tableTop, { width: 80, align: 'right' });
        
        // Table header line
        doc.moveTo(50, tableTop + 15).lineTo(545, tableTop + 15).strokeColor('#E5E7EB').stroke();
        
        // Items
        let yPosition = tableTop + 30;
        doc.fontSize(9).font('Helvetica').fillColor('#374151');
        
        cart.forEach((item, index) => {
          const itemTotal = parseFloat(item.price) * item.quantity;
          
          // Item name
          doc.text(item.name, 50, yPosition, { width: 230 });
          
          // Quantity
          doc.text(`${item.quantity} ${item.unit || 'pcs'}`, 300, yPosition, { width: 50, align: 'center' });
          
          // Unit price
          doc.text(`Rs. ${parseFloat(item.price).toFixed(2)}`, 370, yPosition, { width: 80, align: 'right' });
          
          // Total
          doc.text(`Rs. ${itemTotal.toFixed(2)}`, 470, yPosition, { width: 80, align: 'right' });
          
          yPosition += 25;
          
          // Add page if needed
          if (yPosition > 700) {
            doc.addPage();
            yPosition = 50;
          }
        });
        
        // Subtotal line
        yPosition += 10;
        doc.moveTo(50, yPosition).lineTo(545, yPosition).strokeColor('#E5E7EB').stroke();
        
        // Total Section
        yPosition += 20;
        doc.fontSize(12).font('Helvetica-Bold').fillColor('#111827');
        doc.text('TOTAL:', 370, yPosition, { width: 80, align: 'right' });
        doc.fontSize(14).fillColor('#3B82F6').text(`Rs. ${parseFloat(total).toFixed(2)}`, 470, yPosition, { width: 80, align: 'right' });
        
        // Footer
        const footerY = 750;
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111827').text('Thank you for your business!', 50, footerY, { align: 'center', width: 495 });
        doc.fontSize(8).font('Helvetica').fillColor('#6B7280').text('Powered by ZapOs - The Operating System for Modern Indian Retail', 50, footerY + 20, { align: 'center', width: 495 });
        
        // Finalize PDF
        doc.end();
        
        writeStream.on('finish', () => {
          console.log(`✅ PDF receipt generated: ${outputPath}`);
          resolve(outputPath);
        });
        
        writeStream.on('error', (error) => {
          console.error('❌ PDF generation error:', error);
          reject(error);
        });
        
      } catch (error) {
        console.error('❌ PDF creation error:', error);
        reject(error);
      }
    });
  }

  /**
   * Generate receipt filename
   * @param {string} invoiceNumber - Invoice number
   * @returns {string} - Filename
   */
  static generateFilename(invoiceNumber) {
    return `receipt_${invoiceNumber}_${Date.now()}.pdf`;
  }

  /**
   * Get receipts directory path
   * @returns {string} - Directory path
   */
  static getReceiptsDir() {
    const receiptsDir = path.join(__dirname, '..', 'receipts');
    if (!fs.existsSync(receiptsDir)) {
      fs.mkdirSync(receiptsDir, { recursive: true });
    }
    return receiptsDir;
  }

  /**
   * Clean up old receipts (older than 7 days)
   */
  static async cleanupOldReceipts() {
    try {
      const receiptsDir = this.getReceiptsDir();
      const files = fs.readdirSync(receiptsDir);
      const now = Date.now();
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      
      files.forEach(file => {
        const filePath = path.join(receiptsDir, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtimeMs > sevenDays) {
          fs.unlinkSync(filePath);
          console.log(`🗑️ Deleted old receipt: ${file}`);
        }
      });
    } catch (error) {
      console.error('Error cleaning up receipts:', error);
    }
  }
}

module.exports = PDFReceiptService;
