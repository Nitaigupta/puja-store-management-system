import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Store from '../models/Store.js';
import { protect, staff } from '../middleware/auth.js';
import { andFilter, inScope, httpError } from '../utils/scope.js';

const router = Router();

// Place an order from ONE store. Stock is reserved atomically: the decrement only succeeds if enough
// stock is left, so two buyers can never both take the last unit. If anything fails, earlier
// decrements are put back.
router.post('/', protect, async (req, res, next) => {
  const reserved = [];
  try {
    const { items, address, storeId } = req.body;
    if (!Array.isArray(items) || !items.length) throw httpError(400, 'Your cart is empty');
    if (!address?.name || !address?.phone || !address?.line || !address?.city || !address?.pincode)
      throw httpError(400, 'Please fill in the full delivery address');
    const store = await Store.findById(storeId);
    if (!store || !store.active) throw httpError(400, 'Please choose a delivery pincode first');

    const merged = new Map();
    for (const it of items) merged.set(String(it.product), (merged.get(String(it.product)) || 0) + Math.max(1, parseInt(it.qty, 10) || 1));

    const lines = [];
    let total = 0;
    for (const [productId, qty] of merged) {
      const product = await Product.findById(productId);
      if (!product) throw httpError(404, 'An item in your cart is no longer available');
      const inv = await Inventory.findOneAndUpdate(
        { store: store._id, product: product._id, quantity: { $gte: qty } },
        { $inc: { quantity: -qty } }, { new: true });
      if (!inv) throw httpError(400, `Not enough stock of ${product.name} at ${store.name}`);
      reserved.push({ id: inv._id, qty });
      const price = inv.price ?? product.price; // price always comes from the server
      lines.push({ product: product._id, name: product.name, price, qty });
      total += price * qty;
    }
    const order = await Order.create({
      user: req.user._id, store: store._id, storeName: store.name, state: store.state, zone: store.zone,
      items: lines, total, address,
    });
    res.status(201).json(order);
  } catch (e) {
    for (const r of reserved) await Inventory.updateOne({ _id: r.id }, { $inc: { quantity: r.qty } });
    next(e);
  }
});

router.get('/mine', protect, async (req, res, next) => {
  try { res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});

router.get('/', protect, staff, async (req, res, next) => {
  try {
    const { state, status } = req.query;
    const filter = andFilter(req.user, state && { state }, status && { status });
    res.json(await Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).limit(200));
  } catch (e) { next(e); }
});

router.put('/:id/status', protect, staff, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) throw httpError(404, 'Order not found');
    if (!inScope(req.user, order)) throw httpError(403, 'This order belongs to another store or region');
    const next_ = req.body.status;
    if (!Order.schema.path('status').enumValues.includes(next_)) throw httpError(400, 'Invalid status');
    if (order.status === 'Cancelled') throw httpError(400, 'A cancelled order cannot be changed');
    if (next_ === 'Cancelled') // put the stock back
      for (const i of order.items) await Inventory.updateOne({ store: order.store, product: i.product }, { $inc: { quantity: i.qty } });
    order.status = next_;
    await order.save();
    res.json(order);
  } catch (e) { next(e); }
});

export default router;
