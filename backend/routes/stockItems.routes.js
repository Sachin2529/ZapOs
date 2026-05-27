const express = require('express');
const router = express.Router();
const StockItemsController = require('../controllers/stockItems.controller');

// Stock Items CRUD
router.get('/', StockItemsController.getAll);
router.get('/:id', StockItemsController.getById);
router.post('/', StockItemsController.create);
router.put('/:id', StockItemsController.update);
router.patch('/:id/adjust', StockItemsController.adjustQuantity);
router.delete('/:id', StockItemsController.delete);

// BOM (Bill of Materials) routes
router.get('/bom/:productId', StockItemsController.getProductBOM);
router.post('/bom/:productId', StockItemsController.saveProductBOM);

module.exports = router;