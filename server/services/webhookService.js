const axios = require('axios');
const crypto = require('crypto');
const Webhook = require('../models/Webhook');

const dispatchWebhooks = async ({ brandId, eventType, payload }) => {
  try {
    const hooks = await Webhook.find({ brandId, eventType, isActive: true });
    if (!hooks.length) return;

    const body = JSON.stringify({ event: eventType, data: payload, timestamp: new Date().toISOString() });

    const promises = hooks.map(async (hook) => {
      const headers = { 'Content-Type': 'application/json' };
      if (hook.secret) {
        const sig = crypto.createHmac('sha256', hook.secret).update(body).digest('hex');
        headers['X-InventoryOS-Signature'] = `sha256=${sig}`;
      }
      try {
        await axios.post(hook.url, body, { headers, timeout: 5000 });
        await Webhook.findByIdAndUpdate(hook._id, {
          lastTriggeredAt: new Date(),
          failureCount: 0,
        });
        console.log(`🪝 Webhook fired → ${hook.url} [${eventType}]`);
      } catch (err) {
        await Webhook.findByIdAndUpdate(hook._id, { $inc: { failureCount: 1 } });
        console.warn(`⚠️  Webhook failed (${hook.url}): ${err.message}`);
        if (hook.failureCount + 1 >= 5) {
          await Webhook.findByIdAndUpdate(hook._id, { isActive: false });
          console.warn(`🔕 Webhook ${hook._id} disabled after 5 failures`);
        }
      }
    });

    await Promise.allSettled(promises);
  } catch (err) {
    console.error('Webhook dispatch error:', err.message);
  }
};

module.exports = { dispatchWebhooks };
