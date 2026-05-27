const express = require('express');
const router = express.Router();
const OwnerController = require('../controllers/owner.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

router.use(authenticate, requireRole('owner', 'superadmin'));

router.get('/employees', OwnerController.getEmployees);
router.post('/employees', OwnerController.createEmployee);
router.put('/employees/:id', OwnerController.updateEmployeePin);
router.delete('/employees/:id', OwnerController.deleteEmployee);

module.exports = router;