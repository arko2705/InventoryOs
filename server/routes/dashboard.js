const express = require('express');
const Product = require('../models/Product');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');
const { cacheGet, cacheSet } = require('../services/cacheService');

const router = express.Router();

// GET /dashboard/stats — overview stats for brand
router.get('/stats', protect, async (req, res) => {
  try {
    const cacheKey = `dashboard:stats:${req.brandId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ success: true, source: 'cache', ...cached });

    const products = await Product.find({ brandId: req.brandId });

    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + p.totalStock, 0);
    const lowStockItems = products.filter((p) => p.totalStock <= p.lowStockThreshold && p.totalStock > 0);
    const outOfStockItems = products.filter((p) => p.totalStock === 0);
    const totalValue = products.reduce((sum, p) => sum + p.totalStock * p.price, 0);

    const stats = {
      totalProducts,
      totalStock,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      totalInventoryValue: parseFloat(totalValue.toFixed(2)),
      lowStockItems: lowStockItems.map((p) => ({ sku: p.sku, name: p.name, stock: p.totalStock, threshold: p.lowStockThreshold })),
    };

    await cacheSet(cacheKey, stats, 30);
    res.json({ success: true, source: 'db', ...stats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /dashboard/activity — recent activity feed
router.get('/activity', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const activities = await Activity.find({ brandId: req.brandId })
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ success: true, activities });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
