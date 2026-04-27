const express = require('express');
const { body, validationResult } = require('express-validator');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
const { cacheDel } = require('../services/cacheService');
const { enqueueInventoryEvent } = require('../queues/inventoryQueue');

const router = express.Router();

const MAX_RETRIES = 3;

// POST /purchase — atomic purchase with optimistic locking retry
router.post(
  '/',
  protect,
  [
    body('sku').notEmpty().withMessage('SKU required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be >= 1'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { sku, quantity = 1 } = req.body;
    const brandId = req.brandId;
    const qty = parseInt(quantity);

    let attempt = 0;

    while (attempt < MAX_RETRIES) {
      attempt++;
      try {
        // ─── Atomic update with stock guard ───────────────────────────────
        // Ensures: totalStock - qty >= bufferStock (no oversell, no negatives)
        const result = await Product.findOneAndUpdate(
          {
            sku: sku.toUpperCase(),
            brandId,
            $expr: { $gte: [{ $subtract: ['$totalStock', qty] }, '$bufferStock'] },
          },
          {
            $inc: { totalStock: -qty, version: 1 },
          },
          { new: true }
        );

        if (!result) {
          // Check if product exists at all
          const exists = await Product.findOne({ sku: sku.toUpperCase(), brandId });
          if (!exists) return res.status(404).json({ success: false, message: 'Product not found' });
          return res.status(409).json({
            success: false,
            message: 'Insufficient stock — cannot fulfill this purchase',
            availableStock: Math.max(0, exists.totalStock - exists.bufferStock),
          });
        }

        // ─── Bust cache ───────────────────────────────────────────────────
        await cacheDel(`products:${brandId}`);
        await cacheDel(`product:${brandId}:${sku.toUpperCase()}`);

        // ─── Push to queue (async: email + webhook + socket + activity) ───
        await enqueueInventoryEvent('purchase.completed', {
          brandId: brandId.toString(),
          sku: result.sku,
          productName: result.name,
          newStock: result.totalStock,
          threshold: result.lowStockThreshold,
          brandName: req.user.brandId.name,
          recipientEmail: req.user.email,
        });

        return res.json({
          success: true,
          message: 'Purchase successful',
          sku: result.sku,
          productName: result.name,
          remainingStock: result.totalStock,
          quantity: qty,
        });
      } catch (err) {
        if (attempt >= MAX_RETRIES) {
          return res.status(500).json({ success: false, message: `Purchase failed after ${MAX_RETRIES} attempts: ${err.message}` });
        }
        // Exponential backoff before retry
        await new Promise((r) => setTimeout(r, 100 * Math.pow(2, attempt)));
      }
    }
  }
);

module.exports = router;
