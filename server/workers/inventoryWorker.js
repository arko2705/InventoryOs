const { Worker } = require('bullmq');
const { getRedis } = require('../config/redis');
const { sendLowStockAlert, sendOutOfStockAlert } = require('../services/emailService');
const { dispatchWebhooks } = require('../services/webhookService');
const Activity = require('../models/Activity');

const startInventoryWorker = (io) => {
  try {
    const worker = new Worker(
      'inventory-events',
      async (job) => {
        const { name, data } = job;
        console.log(`⚙️  Processing job: ${name}`);

        switch (name) {
          case 'purchase.completed': {
            const { brandId, sku, productName, newStock, threshold, brandName, recipientEmail } = data;

            // Log activity
            await Activity.create({
              brandId,
              type: 'purchase',
              message: `Purchase of ${productName} (${sku}). Stock: ${newStock}`,
              sku,
              productName,
              stockDelta: -1,
              newStock,
            });

            // Emit socket event
            if (io) {
              io.to(`brand:${brandId}`).emit('stock:updated', { sku, newStock, productName });
            }

            // Dispatch webhook
            await dispatchWebhooks({ brandId, eventType: 'purchase.completed', payload: { sku, newStock, productName } });
            await dispatchWebhooks({ brandId, eventType: 'stock.updated', payload: { sku, newStock } });

            // Check thresholds
            if (newStock === 0) {
              await Activity.create({
                brandId, type: 'out_of_stock',
                message: `🚨 ${productName} (${sku}) is OUT OF STOCK`,
                sku, productName, newStock,
              });
              if (io) io.to(`brand:${brandId}`).emit('stock:out', { sku, productName });
              await dispatchWebhooks({ brandId, eventType: 'stock.out', payload: { sku, productName } });
              if (recipientEmail) await sendOutOfStockAlert({ brandName, sku, productName, recipientEmail });
            } else if (newStock <= threshold) {
              await Activity.create({
                brandId, type: 'low_stock_alert',
                message: `⚠️ Low stock: ${productName} (${sku}) → ${newStock} units`,
                sku, productName, newStock,
              });
              if (io) io.to(`brand:${brandId}`).emit('stock:low', { sku, productName, newStock, threshold });
              await dispatchWebhooks({ brandId, eventType: 'stock.low', payload: { sku, newStock, threshold } });
              if (recipientEmail) await sendLowStockAlert({ brandName, sku, productName, currentStock: newStock, threshold, recipientEmail });
            }
            break;
          }

          case 'product.restocked': {
            const { brandId, sku, productName, newStock } = data;
            await Activity.create({
              brandId, type: 'restock',
              message: `Restocked ${productName} (${sku}). New stock: ${newStock}`,
              sku, productName, stockDelta: newStock, newStock,
            });
            if (io) io.to(`brand:${brandId}`).emit('stock:updated', { sku, newStock, productName });
            await dispatchWebhooks({ brandId, eventType: 'stock.updated', payload: { sku, newStock } });
            break;
          }

          case 'product.added': {
            const { brandId, sku, productName } = data;
            await Activity.create({
              brandId, type: 'product_added',
              message: `New product added: ${productName} (${sku})`,
              sku, productName,
            });
            break;
          }

          default:
            console.warn(`Unknown job type: ${name}`);
        }
      },
      { connection: getRedis(), concurrency: 5 }
    );

    worker.on('completed', (job) => console.log(`✅ Job done: ${job.name}`));
    worker.on('failed', (job, err) => console.error(`❌ Job failed: ${job.name} → ${err.message}`));
    console.log('🚀 Inventory worker started');
    return worker;
  } catch (err) {
    console.warn('⚠️  Worker skipped (Redis unavailable):', err.message);
    return null;
  }
};

module.exports = { startInventoryWorker };
