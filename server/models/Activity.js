const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['purchase', 'restock', 'product_added', 'product_updated', 'low_stock_alert', 'out_of_stock'],
    },
    message: { type: String, required: true },
    sku: { type: String, default: null },
    productName: { type: String, default: null },
    stockDelta: { type: Number, default: 0 },
    newStock: { type: Number, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Activity', activitySchema);
