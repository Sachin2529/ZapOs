const express = require('express');
const router = express.Router();
const SalesController = require('../controllers/sales.controller');

// Get all customers (for management page)
router.get('/list', SalesController.getCustomers);

// Checkout and create sale
router.post('/', SalesController.checkout);

// Get recent sales
router.get('/recent', SalesController.getRecent);

// Get single sale
router.get('/:id', SalesController.getById);

// Delete sale
router.delete('/:id', SalesController.delete);

// Get customer purchase history
router.get('/customer/:phone', SalesController.getByCustomer);

// Get customer summary
router.get('/summary/:phone', SalesController.getSummary);

// Update customer details
router.put('/customer/:phone', SalesController.updateCustomer);

// Delete customer (anonymize)
router.delete('/customer/:phone', SalesController.deleteCustomer);

module.exports = router;
