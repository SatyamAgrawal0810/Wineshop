import { paystackService } from '../../shared/services/paystackService.js';
import { orderService } from '../orders/orderService.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';
import { logger } from '../../shared/logger.js';

// ==================== PAYSTACK CONTROLLERS ====================

// Initialize Paystack transaction
export const initializePaystackTransaction = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    throw new ApiError(400, 'Order ID is required');
  }

  const order = await orderService.getOrderById(orderId);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'Order has already been paid');
  }

  if (order.status === 'cancelled') {
    throw new ApiError(400, 'Cannot process payment for cancelled order');
  }

  const orderData = {
    orderId: order._id,
    orderNumber: order.orderNumber,
    customerEmail: order.shippingAddress.email,
    grandTotal: order.grandTotal,
  };

  const paystackResponse = await paystackService.initializeTransaction(orderData);

  // Update order with payment reference using direct mongoose update
  const Order = (await import('../orders/orderModel.js')).default;
  const updatedOrder = await Order.findByIdAndUpdate(
    orderId, 
    {
      $set: {
        'paymentDetails.paystackReference': paystackResponse.reference,
      }
    },
    { new: true }
  );

  res.status(200).json({
    success: true,
    message: 'Paystack transaction initialized successfully',
    data: {
      authorizationUrl: paystackResponse.authorizationUrl,
      accessCode: paystackResponse.accessCode,
      reference: paystackResponse.reference,
      orderId: order._id,
      orderNumber: order.orderNumber,
      amount: order.grandTotal,
    },
  });
});

// Verify Paystack transaction
export const verifyPaystackTransaction = asyncHandler(async (req, res) => {
  const { reference } = req.query;

  if (!reference) {
    throw new ApiError(400, 'Payment reference is required');
  }

  const verificationResult = await paystackService.verifyTransaction(reference);

  // Try to find order by reference
  const order = await orderService.getAllOrders({
    'paymentDetails.paystackReference': reference,
  });

  if (!order.orders || order.orders.length === 0) {
    throw new ApiError(404, 'Order not found for this payment reference');
  }

  const orderData = order.orders[0];

  if (verificationResult.success && verificationResult.status === 'success') {
    await orderService.updatePaymentStatus(orderData._id, 'paid', {
      paystackReference: reference,
      paymentMethod: 'paystack',
      paymentChannel: verificationResult.channel,
      paidAt: new Date(verificationResult.paidAt),
      amount: verificationResult.amount,
      currency: verificationResult.currency,
    });

    await orderService.updateOrderStatus(orderData._id, 'confirmed');
  } else {
    await orderService.updatePaymentStatus(orderData._id, 'failed', {
      paystackReference: reference,
      failureReason: 'Payment verification failed',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Payment verification completed',
    data: {
      orderId: orderData._id,
      orderNumber: orderData.orderNumber,
      paymentStatus: verificationResult.success ? 'paid' : 'failed',
      verificationResult,
    },
  });
});

// Get Paystack public key
export const getPaystackConfig = asyncHandler(async (req, res) => {
  const { config } = await import('../../config/env.js');
  
  res.status(200).json({
    success: true,
    message: 'Paystack configuration retrieved',
    data: {
      publicKey: config.paystack.publicKey,
    },
  });
});
