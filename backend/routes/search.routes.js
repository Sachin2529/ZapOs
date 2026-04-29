const express = require('express');
const router = express.Router();
const ProductModel = require('../models/product.model');

// Search products
router.get('/', async (req, res) => {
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
});

module.exports = router;
