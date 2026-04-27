const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 2525,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Rate limit simple in-memory tracker
const emailCooldowns = new Map();
const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes per SKU

const sendLowStockAlert = async ({ brandName, sku, productName, currentStock, threshold, recipientEmail }) => {
  const key = `${brandName}:${sku}`;
  const lastSent = emailCooldowns.get(key);
  if (lastSent && Date.now() - lastSent < COOLDOWN_MS) {
    console.log(`⏱️  Email cooldown active for ${sku}, skipping`);
    return;
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #0f172a; color: #e2e8f0; padding: 32px; border-radius: 12px;">
      <h2 style="color: #f59e0b;">⚠️ Low Stock Alert</h2>
      <p>Hi <strong>${brandName}</strong> team,</p>
      <p>The stock for <strong>${productName}</strong> (SKU: <code>${sku}</code>) has dropped below threshold.</p>
      <table style="width:100%; border-collapse: collapse; margin-top: 16px;">
        <tr style="background:#1e293b;">
          <td style="padding:12px; color:#94a3b8;">Current Stock</td>
          <td style="padding:12px; color:#f87171; font-weight:bold;">${currentStock} units</td>
        </tr>
        <tr>
          <td style="padding:12px; color:#94a3b8;">Threshold</td>
          <td style="padding:12px; color:#fbbf24;">${threshold} units</td>
        </tr>
      </table>
      <p style="margin-top:24px; color:#64748b; font-size:12px;">This alert was sent by InventoryOS. Restock soon to avoid stockouts.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: recipientEmail,
      subject: `⚠️ Low Stock Alert: ${productName} (${sku})`,
      html,
    });
    emailCooldowns.set(key, Date.now());
    console.log(`📧 Low stock email sent for ${sku}`);
  } catch (err) {
    console.error(`❌ Email send failed: ${err.message}`);
  }
};

const sendOutOfStockAlert = async ({ brandName, sku, productName, recipientEmail }) => {
  const key = `${brandName}:${sku}:oos`;
  const lastSent = emailCooldowns.get(key);
  if (lastSent && Date.now() - lastSent < COOLDOWN_MS) return;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #0f172a; color: #e2e8f0; padding: 32px; border-radius: 12px;">
      <h2 style="color: #ef4444;">🚨 Out of Stock!</h2>
      <p><strong>${productName}</strong> (SKU: <code>${sku}</code>) is now <strong style="color:#ef4444;">OUT OF STOCK</strong>.</p>
      <p>Immediate restocking is required to continue sales.</p>
      <p style="margin-top:24px; color:#64748b; font-size:12px;">InventoryOS Alert System</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: recipientEmail,
      subject: `🚨 Out of Stock: ${productName} (${sku})`,
      html,
    });
    emailCooldowns.set(key, Date.now());
  } catch (err) {
    console.error(`❌ OOS email failed: ${err.message}`);
  }
};

module.exports = { sendLowStockAlert, sendOutOfStockAlert };
