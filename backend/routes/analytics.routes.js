const express = require('express');
const router = express.Router();
const AnalyticsController = require('../controllers/analytics.controller');

// Dashboard summary
router.get('/summary', AnalyticsController.getDashboardSummary);
router.get('/dashboard', AnalyticsController.getDashboardSummary);

// Monthly revenue
router.get('/monthly', AnalyticsController.getMonthlyRevenue);

// Top selling products
router.get('/top-selling', AnalyticsController.getTopSelling);

// Low stock items
router.get('/low-stock', AnalyticsController.getLowStock);

// Payment mode distribution
router.get('/payment-distribution', AnalyticsController.getPaymentDistribution);

// Category performance
router.get('/category-performance', AnalyticsController.getCategoryPerformance);

module.exports = router;
