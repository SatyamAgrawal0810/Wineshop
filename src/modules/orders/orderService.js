import Order from './orderModel.js';
import { Wine } from '../products/wineModel.js';
import ApiError from '../../shared/utils/ApiError.js';

export const orderService = {
  // Create a new order
  async createOrder(orderData) {
    // Validate wine availability and prices
    const items = [];
    let totalAmount = 0;
    
    for (const item of orderData.items) {
      const wine = await Wine.findById(item.wine);
      if (!wine) {
        throw new ApiError(404, `Wine with ID ${item.wine} not found`);
      }
      
      if (!wine.inStock || wine.stockQuantity < item.quantity) {
        throw new ApiError(400, `Insufficient stock for wine: ${wine.name}`);
      }
      
      const itemData = {
        wine: wine._id,
        quantity: item.quantity,
        price: wine.price,
        subtotal: wine.price * item.quantity
      };
      
      items.push(itemData);
      totalAmount += itemData.subtotal;
    }
    
    // No shipping charges or tax - grand total equals total amount
    const shippingCost = 0;
    const tax = 0;
    const grandTotal = totalAmount;
    
    // Create order
    const order = new Order({
      ...orderData,
      items,
      totalAmount,
      shippingCost,
      tax,
      grandTotal
    });
    
    await order.save();
    
    // Update wine stock quantities
    for (const item of items) {
      await Wine.findByIdAndUpdate(
        item.wine,
        { $inc: { stockQuantity: -item.quantity } }
      );
    }
    
    return order;
  },
  
  // Get all orders with filtering and pagination
  async getAllOrders(query = {}) {
    const {
      page = 1,
      limit = 10,
      status,
      paymentStatus,
      paymentMethod,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = query;
    
    const filter = {};
    
    // Add filters
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    
    // Handle additional dynamic filters (for complex queries)
    Object.keys(query).forEach(key => {
      if (!['page', 'limit', 'status', 'paymentStatus', 'paymentMethod', 'search', 'sortBy', 'sortOrder'].includes(key)) {
        filter[key] = query[key];
      }
    });
    
    // Search functionality
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { 'shippingAddress.fullName': { $regex: search, $options: 'i' } },
        { 'shippingAddress.email': { $regex: search, $options: 'i' } }
      ];
    }
    
    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };
    
    const orders = await Order.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('items.wine', 'name price images category');
    
    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    
    return {
      orders,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalOrders: total,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    };
  },
  
  // Get order by ID
  async getOrderById(orderId) {
    const order = await Order.findById(orderId)
      .populate('items.wine', 'name price images category stockQuantity');
    
    if (!order) {
      throw new ApiError(404, 'Order not found');
    }
    
    return order;
  },
  
  // Get order by order number
  async getOrderByNumber(orderNumber) {
    const order = await Order.findOne({ orderNumber })
      .populate('items.wine', 'name price images category stockQuantity');
    
    if (!order) {
      throw new ApiError(404, 'Order not found');
    }
    
    return order;
  },
  
  // Update order status
  async updateOrderStatus(orderId, status, updateData = {}) {
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      throw new ApiError(400, 'Invalid order status');
    }
    
    const updateFields = { status, ...updateData };
    
    // Set timestamps for specific statuses
    if (status === 'delivered') {
      updateFields.deliveredAt = new Date();
    } else if (status === 'cancelled') {
      updateFields.cancelledAt = new Date();
    }
    
    const order = await Order.findByIdAndUpdate(
      orderId,
      updateFields,
      { new: true, runValidators: true }
    );
    
    if (!order) {
      throw new ApiError(404, 'Order not found');
    }
    
    // If order is cancelled, restore wine stock
    if (status === 'cancelled' && order.status !== 'cancelled') {
      for (const item of order.items) {
        await Wine.findByIdAndUpdate(
          item.wine,
          { $inc: { stockQuantity: item.quantity } }
        );
      }
    }
    
    return order;
  },
  
  // Update payment status
  async updatePaymentStatus(orderId, paymentStatus, paymentDetails = {}) {
    const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
    
    if (!validPaymentStatuses.includes(paymentStatus)) {
      throw new ApiError(400, 'Invalid payment status');
    }
    
    const updateFields = { paymentStatus };
    
    // Set payment details and timestamp
    if (paymentStatus === 'paid') {
      updateFields['paymentDetails.paidAt'] = new Date();
      if (paymentDetails) {
        Object.keys(paymentDetails).forEach(key => {
          updateFields[`paymentDetails.${key}`] = paymentDetails[key];
        });
      }
    }
    
    const order = await Order.findByIdAndUpdate(
      orderId,
      updateFields,
      { new: true, runValidators: true }
    );
    
    if (!order) {
      throw new ApiError(404, 'Order not found');
    }
    
    return order;
  },
  
  // Calculate shipping cost based on location and order value
  calculateShipping(shippingAddress, orderTotal) {
    // Free shipping for orders above ₦50,000
    if (orderTotal >= 50000) {
      return 0;
    }
    
    // Base shipping rates by state (Nigeria)
    const shippingRates = {
      'Lagos': 2000,
      'Abuja': 3000,
      'Port Harcourt': 3500,
      'Kano': 4000,
      'Ibadan': 2500,
      'Benin': 3000,
      'Enugu': 3500,
      'Kaduna': 4000,
      'Onitsha': 3000,
      'Warri': 3500,
      'default': 4500 // Other states
    };
    
    const state = shippingAddress.state;
    return shippingRates[state] || shippingRates.default;
  },
  
  // Calculate tax (VAT)
  calculateTax(orderTotal) {
    // 7.5% VAT in Nigeria
    return Math.round(orderTotal * 0.075);
  },
  
  // Get order statistics for admin dashboard
  async getOrderStats() {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const completedOrders = await Order.countDocuments({ status: 'delivered' });
    const cancelledOrders = await Order.countDocuments({ status: 'cancelled' });
    
    // Revenue calculation
    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' } } }
    ]);
    
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;
    
    // Recent orders (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentOrders = await Order.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    
    return {
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      recentOrders
    };
  }
};