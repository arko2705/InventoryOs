const mongoose = require('mongoose');

const webhookSchema = new mongoose.Schema(
  {
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    url: { type: String, required: true, trim: true },
    eventType: {
      type: String,
      required: true,
      enum: ['stock.updated', 'stock.low', 'stock.out', 'purchase.completed'],
    },
    secret: { type: String, default: '' }, // HMAC signing secret
    isActive: { type: Boolean, default: true },
    lastTriggeredAt: { type: Date, default: null },
    failureCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Webhook', webhookSchema);
