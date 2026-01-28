import mongoose from 'mongoose';

const wineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Wine name is required'],
    trim: true,
    maxLength: [100, 'Wine name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Wine description is required'],
    maxLength: [2000, 'Description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    maxLength: [500, 'Short description cannot exceed 500 characters']
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WineCategory',
    // required: [true, 'Wine category is required']
  },
  type: {
    type: String,
    enum: ['red', 'white', 'rosé', 'sparkling', 'dessert', 'fortified'],
    required: [true, 'Wine type is required']
  },
  vintage: {
    type: Number,
    min: [1800, 'Vintage must be after 1800'],
    max: [new Date().getFullYear(), 'Vintage cannot be in the future']
  },
  alcohol: {
    type: Number,
    min: [0, 'Alcohol content cannot be negative'],
    max: [50, 'Alcohol content cannot exceed 50%']
  },
  region: {
    type: String,
    trim: true
  },
  producer: {
    type: String,
    trim: true
  },
  brand: {
    type: String,
    trim: true
  },
  grapeVariety: [{
    type: String,
    trim: true
  }],
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  caseQuantity: {
    type: Number,
    min: [1, 'Case quantity must be at least 1'],
    default: 6
  },
  caseSize: {
    type: String,
    default: '75 CL'
  },
  exDutyVAT: {
    type: Boolean,
    default: true
  },
  currency: {
    type: String,
    default: 'NGN',
    enum: ['NGN', 'USD', 'EUR']
  },
  stock: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  inStock: {
    type: Boolean,
    default: function() {
      return this.stock > 0;
    }
  },
  images: [{
    fileId: {
      type: String,
      required: true
    },
    fileName: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    thumbnailUrl: {
      type: String
    },
    filePath: {
      type: String,
      required: true
    },
    size: {
      type: Number
    },
    alt: {
      type: String,
      default: ''
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  featured: {
    type: Boolean,
    default: false
  },
  bestseller: {
    type: Boolean,
    default: false
  },
  newArrival: {
    type: Boolean,
    default: false
  },
  onSale: {
    type: Boolean,
    default: false
  },
  tastingNotes: {
    aroma: String,
    taste: String,
    finish: String,
    color: String,
    body: {
      type: String,
      enum: ['light', 'medium', 'full']
    }
  },
  foodPairing: [String],
  servingTemperature: {
    min: Number,
    max: Number,
    unit: {
      type: String,
      default: 'celsius'
    }
  },
  bottleSize: {
    type: String,
    default: '750ml'
  },
  tags: [String],
  seo: {
    metaTitle: String,
    metaDescription: String,
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'discontinued'],
    default: 'active'
  },
  ratings: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
wineSchema.index({ name: 'text', description: 'text', shortDescription: 'text' });
wineSchema.index({ category: 1 });
wineSchema.index({ type: 1 });
wineSchema.index({ price: 1 });
wineSchema.index({ featured: 1 });
wineSchema.index({ bestseller: 1 });
wineSchema.index({ newArrival: 1 });
wineSchema.index({ onSale: 1 });
wineSchema.index({ status: 1 });
wineSchema.index({ 'ratings.average': -1 });

// Generate slug before saving
wineSchema.pre('save', function(next) {
  if (this.isModified('name') || !this.seo.slug) {
    this.seo.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
  }
  
  // Update inStock based on stock quantity
  this.inStock = this.stock > 0;
  
  next();
});

// Virtual for primary image
wineSchema.virtual('primaryImage').get(function() {
  const primaryImg = this.images.find(img => img.isPrimary);
  return primaryImg || this.images[0] || null;
});

// Ensure virtuals are included in JSON output
wineSchema.set('toJSON', { virtuals: true });
wineSchema.set('toObject', { virtuals: true });

export const Wine = mongoose.model('Wine', wineSchema);