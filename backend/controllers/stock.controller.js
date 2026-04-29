const ProductModel = require('../models/product.model');
const AIService = require('../services/ai.service');

class StockController {
  // AI-powered stock update
  static async updateWithAI(req, res) {
    try {
      const { sentence } = req.body;
      
      // Validate input
      if (!sentence || sentence.length < 5 || sentence.length > 500) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Sentence must be 5-500 characters' }
        });
      }

      // Extract data using AI
      const extractedData = await AIService.extractStockUpdate(sentence);

      // Get previous product state if exists
      const existingProduct = await ProductModel.findByName(extractedData.productName);
      const previousStock = existingProduct ? parseFloat(existingProduct.stock_quantity) : 0;

      // Upsert product
      const product = await ProductModel.upsert(extractedData, extractedData.action);
      
      // Log stock change
      const StockLogModel = require('../models/stockLog.model');
      await StockLogModel.create({
        productId: product.id,
        changeAmount: extractedData.action === 'ADD' ? extractedData.quantity : -extractedData.quantity,
        previousStock,
        newStock: parseFloat(product.stock_quantity),
        reason: extractedData.action === 'ADD' ? 'PURCHASE' : 'ADJUSTMENT',
        referenceId: null
      });

      return res.status(200).json({
        success: true,
        message: `Updated ${product.name}`,
        data: product
      });
      
    } catch (error) {
      console.error('Stock update error:', error);
      
      if (error.message === 'AI_RATE_LIMIT') {
        return res.status(429).json({
          success: false,
          error: { code: 'RATE_LIMIT', message: 'AI quota exceeded. Try again later.' }
        });
      }
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to update stock' }
      });
    }
  }

  // Get all products
  static async getAll(req, res) {
    try {
      const products = await ProductModel.findAll();
      
      return res.status(200).json({
        success: true,
        data: products
      });
    } catch (error) {
      console.error('Get all products error:', error);
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch products' }
      });
    }
  }

  // Get single product
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const product = await ProductModel.findById(id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product not found' }
        });
      }
      
      return res.status(200).json({
        success: true,
        data: product
      });
    } catch (error) {
      console.error('Get product error:', error);
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to fetch product' }
      });
    }
  }

  // Search products
  static async search(req, res) {
    try {
      const { q } = req.query;
      
      if (!q || q.length < 2) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Query must be at least 2 characters' }
        });
      }
      
      const products = await ProductModel.search(q);
      
      return res.status(200).json({
        success: true,
        data: products
      });
    } catch (error) {
      console.error('Search error:', error);
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Search failed' }
      });
    }
  }

  // Update product manually
  static async update(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Validate updates
      const allowedFields = ['stock_quantity', 'price', 'cost_price', 'category', 'subcategory', 'barcode', 'unit', 'min_stock_threshold'];
      const filteredUpdates = {};
      
      Object.keys(updates).forEach(key => {
        if (allowedFields.includes(key)) {
          filteredUpdates[key] = updates[key];
        }
      });
      
      if (Object.keys(filteredUpdates).length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'No valid fields to update' }
        });
      }
      
      const originalProduct = await ProductModel.findById(id);
      if (!originalProduct) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product not found' }
        });
      }

      const product = await ProductModel.update(id, filteredUpdates);
      
      // Log stock change if stock_quantity was updated
      if (updates.stock_quantity !== undefined) {
        const StockLogModel = require('../models/stockLog.model');
        await StockLogModel.create({
          productId: id,
          changeAmount: parseFloat(updates.stock_quantity) - parseFloat(originalProduct.stock_quantity),
          previousStock: parseFloat(originalProduct.stock_quantity),
          newStock: parseFloat(updates.stock_quantity),
          reason: 'ADJUSTMENT',
          referenceId: null
        });
      }
      
      return res.status(200).json({
        success: true,
        message: 'Product updated',
        data: product
      });
    } catch (error) {
      console.error('Update product error:', error);
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to update product' }
      });
    }
  }

  // Delete product (soft delete)
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const product = await ProductModel.softDelete(id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Product not found' }
        });
      }
      
      return res.status(200).json({
        success: true,
        message: 'Product deleted'
      });
    } catch (error) {
      console.error('Delete product error:', error);
      
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to delete product' }
      });
    }
  }

  // Bulk upsert products
  static async bulkUpsert(req, res) {
    try {
      const { products } = req.body;
      
      if (!products || !Array.isArray(products)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Products array is required' }
        });
      }
      
      const updatedProducts = await ProductModel.bulkUpsert(products);
      
      return res.status(200).json({
        success: true,
        message: `Successfully updated ${updatedProducts.length} products`,
        data: updatedProducts
      });
    } catch (error) {
      console.error('Bulk upsert error:', error);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Failed to bulk update products' }
      });
    }
  }
}

module.exports = StockController;
