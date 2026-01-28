import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  wine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Wine',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  }
});

const shippingAddressSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  country: {
    type: String,
    required: true,
    trim: true,
    default: 'Nigeria'
  },
  postalCode: {
    type: String,
    trim: true
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  items: [orderItemSchema],
  shippingAddress: {
    type: shippingAddressSchema,
    required: true
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  shippingCost: {
    type: Number,
    default: 0,
    min: 0
  },
  tax: {
    type: Number,
    default: 0,
    min: 0
  },
  grandTotal: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['paystack', 'bank_transfer', 'cash_on_delivery'],
    default: 'cash_on_delivery'
  },
  paymentDetails: {
    paymentIntentId: String,
    paystackReference: String,
    paymentMethod: String,
    paymentChannel: String,
    transactionId: String,
    paidAt: Date,
    amount: Number,
    currency: String,
    charges: [mongoose.Schema.Types.Mixed],
    refundId: String,
    refundAmount: Number,
    refundReason: String,
    refundedAt: Date,
    failureReason: String
  },
  notes: {
    type: String,
    trim: true
  },
  trackingNumber: {
    type: String,
    trim: true
  },
  estimatedDelivery: {
    type: Date
  },
  deliveredAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  cancellationReason: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Generate order number before validation
orderSchema.pre('validate', async function(next) {
  if (this.isNew && !this.orderNumber) {
    try {
      const Order = mongoose.model('Order');
      const count = await Order.countDocuments();
      this.orderNumber = `WIN-${String(count + 1).padStart(6, '0')}`;
      console.log('Generated order number:', this.orderNumber);
    } catch (error) {
      console.error('Error generating order number:', error);
      // Fallback to timestamp-based order number
      this.orderNumber = `WIN-${Date.now()}`;
    }
  }
  next();
});

// Calculate totals before saving
orderSchema.pre('save', function(next) {
  // Calculate subtotal for each item
  this.items.forEach(item => {
    item.subtotal = item.quantity * item.price;
  });
  
  // Calculate total amount
  this.totalAmount = this.items.reduce((total, item) => total + item.subtotal, 0);
  
  // Calculate grand total (no shipping or tax charges)
  this.grandTotal = this.totalAmount;
  
  next();
});

// Populate wine details when querying
orderSchema.pre(/^find/, function() {
  this.populate({
    path: 'items.wine',
    select: 'name price category images stockQuantity'
  });
});

const Order = mongoose.model('Order', orderSchema);

export default Order;