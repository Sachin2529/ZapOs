const express = require('express');
const router = express.Router();
const StockController = require('../controllers/stock.controller');

// AI-powered stock update
router.post('/update', StockController.updateWithAI);

// Get all products
router.get('/all', StockController.getAll);

// Get single product
router.get('/:id', StockController.getById);

// Update product manually
router.put('/:id', StockController.update);
router.patch('/:id', StockController.update);

// Bulk upsert products
router.post('/bulk-upsert', StockController.bulkUpsert);

// Delete product (soft delete)
router.delete('/:id', StockController.delete);

module.exports = router;
