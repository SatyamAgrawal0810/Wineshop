import { orderService } from './orderService.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

// Create a new order (Public - no auth required)
export const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, paymentMethod, notes } = req.body;

  // Validate required fields
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Order items are required');
  }

  if (!shippingAddress) {
    throw new ApiError(400, 'Shipping address is required');
  }

  // Validate shipping address fields
  const requiredAddressFields = ['fullName', 'phone', 'email', 'address', 'city', 'state'];
  for (const field of requiredAddressFields) {
    if (!shippingAddress[field]) {
      throw new ApiError(400, `Shipping address ${field} is required`);
    }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(shippingAddress.email)) {
    throw new ApiError(400, 'Please provide a valid email address');
  }

  const orderData = {
    items,
    shippingAddress,
    paymentMethod: paymentMethod || 'cash_on_delivery',
    notes
  };

  const order = await orderService.createOrder(orderData);

  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: {
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        shippingCost: order.shippingCost,
        tax: order.tax,
        grandTotal: order.grandTotal,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        shippingAddress: order.shippingAddress,
        items: order.items,
        createdAt: order.createdAt
      }
    }
  });
});

// Get all orders (Admin only)
export const getAllOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getAllOrders(req.query);

  res.status(200).json({
    success: true,
    message: 'Orders retrieved successfully',
    data: result
  });
});

// Get order by ID (Admin only)
export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, 'Order ID is required');
  }

  const order = await orderService.getOrderById(id);

  res.status(200).json({
    success: true,
    message: 'Order retrieved successfully',
    data: { order }
  });
});

// Get order by order number (Public - for order tracking)
export const getOrderByNumber = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;

  if (!orderNumber) {
    throw new ApiError(400, 'Order number is required');
  }

  const order = await orderService.getOrderByNumber(orderNumber);

  // Return limited information for public access
  const publicOrderInfo = {
    _id: order._id,
    orderNumber: order.orderNumber,
    items: order.items.map(item => ({
      wine: {
        name: item.wine.name,
        images: item.wine.images
      },
      quantity: item.quantity,
      price: item.price,
      subtotal: item.subtotal
    })),
    totalAmount: order.totalAmount,
    shippingCost: order.shippingCost,
    tax: order.tax,
    grandTotal: order.grandTotal,
    status: order.status,
    paymentStatus: order.paymentStatus,
    trackingNumber: order.trackingNumber,
    estimatedDelivery: order.estimatedDelivery,
    createdAt: order.createdAt,
    deliveredAt: order.deliveredAt
  };

  res.status(200).json({
    success: true,
    message: 'Order retrieved successfully',
    data: { order: publicOrderInfo }
  });
});

// Update order status (Admin only)
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, trackingNumber, estimatedDelivery, cancellationReason } = req.body;

  if (!id) {
    throw new ApiError(400, 'Order ID is required');
  }

  if (!status) {
    throw new ApiError(400, 'Order status is required');
  }

  const updateData = {};
  if (trackingNumber) updateData.trackingNumber = trackingNumber;
  if (estimatedDelivery) updateData.estimatedDelivery = new Date(estimatedDelivery);
  if (cancellationReason) updateData.cancellationReason = cancellationReason;

  const order = await orderService.updateOrderStatus(id, status, updateData);

  res.status(200).json({
    success: true,
    message: 'Order status updated successfully',
    data: { order }
  });
});

// Update payment status (Admin only - typically called by payment webhooks)
export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paymentStatus, paymentDetails } = req.body;

  if (!id) {
    throw new ApiError(400, 'Order ID is required');
  }

  if (!paymentStatus) {
    throw new ApiError(400, 'Payment status is required');
  }

  const order = await orderService.updatePaymentStatus(id, paymentStatus, paymentDetails);

  res.status(200).json({
    success: true,
    message: 'Payment status updated successfully',
    data: { order }
  });
});

// Get order statistics (Admin only)
export const getOrderStats = asyncHandler(async (req, res) => {
  const stats = await orderService.getOrderStats();

  res.status(200).json({
    success: true,
    message: 'Order statistics retrieved successfully',
    data: { stats }
  });
});

// Delete order (Admin only - soft delete by cancelling)
export const deleteOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { cancellationReason } = req.body;

  if (!id) {
    throw new ApiError(400, 'Order ID is required');
  }

  const updateData = {};
  if (cancellationReason) updateData.cancellationReason = cancellationReason;

  const order = await orderService.updateOrderStatus(id, 'cancelled', updateData);

  res.status(200).json({
    success: true,
    message: 'Order cancelled successfully',
    data: { order }
  });
});