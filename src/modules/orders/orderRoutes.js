import express from 'express';
import {
  createOrder,
  getAllOrders,
  getOrderById,
  getOrderByNumber,
  updateOrderStatus,
  updatePaymentStatus,
  getOrderStats,
  deleteOrder
} from './orderController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';

const router = express.Router();

// Public routes (no authentication required)
router.post('/', createOrder);                           // Create new order
router.get('/track/:orderNumber', getOrderByNumber);     // Track order by number

// Admin routes (authentication required)
router.get('/', authenticated, authorize(['admin', 'super_admin']), getAllOrders);           // Get all orders
router.get('/stats', authenticated, authorize(['admin', 'super_admin']), getOrderStats);     // Get order statistics
router.get('/:id', authenticated, authorize(['admin', 'super_admin']), getOrderById);        // Get order by ID
router.put('/:id/status', authenticated, authorize(['admin', 'super_admin']), updateOrderStatus);   // Update order status
router.put('/:id/payment', authenticated, authorize(['admin', 'super_admin']), updatePaymentStatus); // Update payment status
router.delete('/:id', authenticated, authorize(['admin', 'super_admin']), deleteOrder);      // Cancel order

export default router;