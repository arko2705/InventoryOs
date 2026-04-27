const express = require('express');
const { body, validationResult } = require('express-validator');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
const { cacheGet, cacheSet, cacheDel, cacheDelPattern } = require('../services/cacheService');
const { enqueueInventoryEvent } = require('../queues/inventoryQueue');

const router = express.Router();

// GET /products — list all products for brand (cached)
router.get('/', protect, async (req, res) => {
  try {
    const cacheKey = `products:${req.brandId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ success: true, source: 'cache', products: cached });

    const products = await Product.find({ brandId: req.brandId }).sort({ createdAt: -1 });
    await cacheSet(cacheKey, products, 60);
    res.json({ success: true, source: 'db', products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /products/:sku — single product
router.get('/:sku', protect, async (req, res) => {
  try {
    const cacheKey = `product:${req.brandId}:${req.params.sku}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ success: true, source: 'cache', product: cached });

    const product = await Product.findOne({ brandId: req.brandId, sku: req.params.sku.toUpperCase() });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    await cacheSet(cacheKey, product, 60);
    res.json({ success: true, source: 'db', product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /products — create product
router.post(
  '/',
  protect,
  [
    body('sku').notEmpty().withMessage('SKU required'),
    body('name').notEmpty().withMessage('Name required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price required'),
    body('totalStock').isInt({ min: 0 }).withMessage('Valid stock required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    try {
      const { sku, name, description, price, totalStock, bufferStock, lowStockThreshold, category, imageUrl } = req.body;

      const existing = await Product.findOne({ brandId: req.brandId, sku: sku.toUpperCase() });
      if (existing) return res.status(409).json({ success: false, message: 'SKU already exists for this brand' });

      const product = await Product.create({
        brandId: req.brandId,
        sku: sku.toUpperCase(),
        name, description, price,
        totalStock: parseInt(totalStock),
        bufferStock: parseInt(bufferStock) || 0,
        lowStockThreshold: parseInt(lowStockThreshold) || 10,
        category: category || 'General',
        imageUrl: imageUrl || '',
      });

      // Invalidate brand product list cache
      await cacheDel(`products:${req.brandId}`);

      // Queue event
      await enqueueInventoryEvent('product.added', {
        brandId: req.brandId.toString(),
        sku: product.sku,
        productName: product.name,
      });

      res.status(201).json({ success: true, product });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// PATCH /products/:sku — update product (restock, update meta)
router.patch('/:sku', protect, async (req, res) => {
  try {
    const sku = req.params.sku.toUpperCase();
    const { totalStock, bufferStock, lowStockThreshold, name, description, price, category, imageUrl } = req.body;

    const product = await Product.findOne({ brandId: req.brandId, sku });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const oldStock = product.totalStock;

    if (totalStock !== undefined) product.totalStock = parseInt(totalStock);
    if (bufferStock !== undefined) product.bufferStock = parseInt(bufferStock);
    if (lowStockThreshold !== undefined) product.lowStockThreshold = parseInt(lowStockThreshold);
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (category !== undefined) product.category = category;
    if (imageUrl !== undefined) product.imageUrl = imageUrl;

    product.version += 1;
    await product.save();

    // Bust cache
    await cacheDel(`products:${req.brandId}`);
    await cacheDel(`product:${req.brandId}:${sku}`);

    // Queue restock event if stock increased
    if (totalStock !== undefined && parseInt(totalStock) > oldStock) {
      await enqueueInventoryEvent('product.restocked', {
        brandId: req.brandId.toString(),
        sku: product.sku,
        productName: product.name,
        newStock: product.totalStock,
      });
    }

    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /products/:sku
router.delete('/:sku', protect, async (req, res) => {
  try {
    const sku = req.params.sku.toUpperCase();
    const result = await Product.findOneAndDelete({ brandId: req.brandId, sku });
    if (!result) return res.status(404).json({ success: false, message: 'Product not found' });

    await cacheDelPattern(`product*${req.brandId}*`);
    res.json({ success: true, message: `Product ${sku} deleted` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
