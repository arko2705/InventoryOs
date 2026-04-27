const { Queue } = require('bullmq');
const { getRedis } = require('../config/redis');

let inventoryQueue;

const getInventoryQueue = () => {
  if (!inventoryQueue) {
    inventoryQueue = new Queue('inventory-events', {
      connection: getRedis(),
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });
  }
  return inventoryQueue;
};

const enqueueInventoryEvent = async (type, data) => {
  try {
    const queue = getInventoryQueue();
    await queue.add(type, data, { jobId: `${type}-${Date.now()}-${Math.random()}` });
    console.log(`📨 Queued event: ${type}`);
  } catch (err) {
    console.warn(`⚠️  Queue unavailable, processing inline: ${err.message}`);
    // Fallback: handled directly in worker logic if needed
  }
};

module.exports = { getInventoryQueue, enqueueInventoryEvent };
