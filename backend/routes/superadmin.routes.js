const express = require('express');
const router = express.Router();
const SuperAdminController = require('../controllers/superadmin.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

router.use(authenticate, requireRole('superadmin'));

router.get('/stats', SuperAdminController.getStats);
router.get('/stores', SuperAdminController.getStores);
router.post('/stores', SuperAdminController.createStore);
router.put('/stores/:id', SuperAdminController.updateStore);
router.delete('/stores/:id', SuperAdminController.deleteStore);
router.get('/stores/:storeId/users', SuperAdminController.getStoreUsers);
router.post('/owners', SuperAdminController.createOwner);
router.post('/users/:userId/reset-password', SuperAdminController.resetPassword);
router.patch('/users/:userId/toggle', SuperAdminController.toggleUser);

module.exports = router;