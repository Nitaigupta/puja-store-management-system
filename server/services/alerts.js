import Order from '../models/Order.js';
import Inventory from '../models/Inventory.js';
import Alert from '../models/Alert.js';
import Suggestion from '../models/Suggestion.js';
import { festivalBoost } from '../config/festivals.js';

const round1 = (n) => Math.round(n * 10) / 10;

// Layer A + B of the agent: plain rules and a simple sales-velocity forecast. No AI needed.
export async function runScan({ lookbackDays = 14 } = {}) {
  const since = new Date(Date.now() - lookbackDays * 864e5);
  const sales = await Order.aggregate([
    { $match: { createdAt: { $gte: since }, status: { $ne: 'Cancelled' } } },
    { $unwind: '$items' },
    { $group: { _id: { store: '$store', product: '$items.product' }, units: { $sum: '$items.qty' } } },
  ]);
  const perDay = new Map(sales.map((s) => [`${s._id.store}:${s._id.product}`, s.units / lookbackDays]));
  const boost = festivalBoost();

  const rows = await Inventory.find().populate('product', 'name').populate('store', 'name state');
  const keep = [];
  const ops = [];
  for (const i of rows) {
    if (!i.product || !i.store) continue;
    const key = `${i.store._id}:${i.product._id}`;
    const velocity = (perDay.get(key) || 0) * boost;
    const daysLeft = velocity > 0 ? i.quantity / velocity : null;

    let kind, severity, message;
    if (i.quantity === 0) {
      kind = 'STOCKOUT'; severity = 'critical';
      message = `${i.product.name} is out of stock at ${i.store.name}`;
    } else if (i.quantity <= i.reorderLevel) {
      kind = 'LOW'; severity = 'high';
      message = `${i.product.name} is low at ${i.store.name}: ${i.quantity} left (reorder level ${i.reorderLevel})`;
    } else if (daysLeft !== null && daysLeft <= 7) {
      kind = 'FORECAST'; severity = 'medium';
      message = `${i.product.name} at ${i.store.name} may run out in about ${Math.ceil(daysLeft)} days at the current sales rate`;
    } else continue;

    keep.push(key);
    ops.push({
      updateOne: {
        filter: { key },
        update: { $set: {
          key, store: i.store._id, storeName: i.store.name, state: i.store.state,
          product: i.product._id, productName: i.product.name, kind, severity, message, open: true,
          quantity: i.quantity, reorderLevel: i.reorderLevel, velocity: round1(velocity),
          daysLeft: daysLeft === null ? null : round1(daysLeft),
        } },
        upsert: true,
      },
    });
  }
  if (ops.length) await Alert.bulkWrite(ops);
  await Alert.updateMany({ open: true, key: { $nin: keep } }, { $set: { open: false } });
  const created = await buildSuggestions();
  return { alerts: keep.length, newSuggestions: created, festivalBoost: boost };
}

// For each serious alert: first try moving surplus stock from another store, otherwise recommend a reorder.
async function buildSuggestions() {
  const alerts = await Alert.find({ open: true, severity: { $in: ['critical', 'high'] } });
  const reserved = new Map(); // donor inventory id -> units already promised in this run
  let created = 0;

  for (const a of alerts) {
    if (await Suggestion.exists({ status: 'pending', store: a.store, product: a.product })) continue;

    const target = Math.max(a.reorderLevel * 3, Math.ceil((a.velocity || 0) * 14));
    const need = Math.max(1, target - a.quantity);

    const donors = (await Inventory.find({ product: a.product, store: { $ne: a.store } }).populate('store', 'name state'))
      .map((d) => ({ d, surplus: d.quantity - d.reorderLevel * 3 - (reserved.get(String(d._id)) || 0) }))
      .filter((x) => x.surplus > 0 && x.d.store)
      .sort((x, y) => (Number(y.d.state === a.state) - Number(x.d.state === a.state)) || y.surplus - x.surplus);

    if (donors.length) {
      const { d, surplus } = donors[0];
      const qty = Math.min(need, surplus);
      reserved.set(String(d._id), (reserved.get(String(d._id)) || 0) + qty);
      await Suggestion.create({
        type: 'TRANSFER', store: a.store, storeName: a.storeName, state: a.state,
        product: a.product, productName: a.productName,
        fromStore: d.store._id, fromStoreName: `${d.store.name} (${d.store.state})`, qty,
        reason: `${a.storeName} has ${a.quantity} left; ${d.store.name} holds ${d.quantity} and can spare ${qty}.`,
      });
    } else {
      await Suggestion.create({
        type: 'REORDER', store: a.store, storeName: a.storeName, state: a.state,
        product: a.product, productName: a.productName, qty: need,
        reason: `No store has spare stock of ${a.productName}. Raise a purchase order to bring ${a.storeName} up to about ${target} units.`,
      });
    }
    created++;
  }
  return created;
}
