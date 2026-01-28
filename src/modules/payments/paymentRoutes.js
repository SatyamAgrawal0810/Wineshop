import express from 'express';
import {
  initializePaystackTransaction,
  verifyPaystackTransaction,
  getPaystackConfig,
} from './paymentController.js';

const router = express.Router();

// ==================== PAYSTACK ROUTES ====================
router.get('/paystack/config', getPaystackConfig);                  // Get Paystack public key
router.post('/paystack/initialize', initializePaystackTransaction); // Initialize Paystack transaction
router.get('/paystack/verify', verifyPaystackTransaction);          // Verify Paystack transaction

export default router;

