const express = require('express');
const { body, validationResult } = require('express-validator');
const Webhook = require('../models/Webhook');
const { protect } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const VALID_EVENTS = ['stock.updated', 'stock.low', 'stock.out', 'purchase.completed'];

// POST /webhooks/register
router.post(
  '/register',
  protect,
  [
    body('url').isURL().withMessage('Valid URL required'),
    body('eventType').isIn(VALID_EVENTS).withMessage(`eventType must be one of: ${VALID_EVENTS.join(', ')}`),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    try {
      const { url, eventType } = req.body;
      const secret = uuidv4().replace(/-/g, '');

      const webhook = await Webhook.create({
        brandId: req.brandId,
        url,
        eventType,
        secret,
      });

      res.status(201).json({
        success: true,
        message: 'Webhook registered',
        webhook: { id: webhook._id, url, eventType, secret, isActive: true },
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// GET /webhooks — list brand webhooks
router.get('/', protect, async (req, res) => {
  try {
    const webhooks = await Webhook.find({ brandId: req.brandId }).sort({ createdAt: -1 });
    res.json({ success: true, webhooks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /webhooks/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const result = await Webhook.findOneAndDelete({ _id: req.params.id, brandId: req.brandId });
    if (!result) return res.status(404).json({ success: false, message: 'Webhook not found' });
    res.json({ success: true, message: 'Webhook deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /webhooks/:id/toggle
router.patch('/:id/toggle', protect, async (req, res) => {
  try {
    const hook = await Webhook.findOne({ _id: req.params.id, brandId: req.brandId });
    if (!hook) return res.status(404).json({ success: false, message: 'Webhook not found' });
    hook.isActive = !hook.isActive;
    hook.failureCount = 0;
    await hook.save();
    res.json({ success: true, isActive: hook.isActive });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
