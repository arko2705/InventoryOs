const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    totalStock: { type: Number, required: true, min: 0, default: 0 },
    bufferStock: { type: Number, required: true, min: 0, default: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    version: { type: Number, default: 0 }, // Optimistic locking
    category: { type: String, default: 'General' },
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

// Compound unique index: sku is unique per brand
productSchema.index({ brandId: 1, sku: 1 }, { unique: true });

// Virtual: available stock
productSchema.virtual('availableStock').get(function () {
  return this.totalStock - this.reservedStock - this.bufferStock;
});

// Virtual: is low stock
productSchema.virtual('isLowStock').get(function () {
  return this.totalStock <= this.lowStockThreshold;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
