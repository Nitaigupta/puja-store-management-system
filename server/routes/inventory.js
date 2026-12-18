import { Router } from 'express';
import mongoose from 'mongoose';
import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import Store from '../models/Store.js';
import { protect, staff } from '../middleware/auth.js';
import { andFilter, canAccessStore, escapeRx } from '../utils/scope.js';

const router = Router();
router.use(protect, staff);

router.get('/', async (req, res, next) => {
  try {
    const { state, store, low, q, page = 1, limit = 25 } = req.query;
    const extras = [];
    if (state) extras.push({ state });
    if (store && mongoose.isValidObjectId(store)) extras.push({ store });
    if (low === '1') extras.push({ $expr: { $lte: ['$quantity', '$reorderLevel'] } });
    if (q) extras.push({ product: { $in: await Product.distinct('_id', { name: new RegExp(escapeRx(q), 'i') }) } });
    const filter = andFilter(req.user, ...extras);
    const p = Math.max(1, +page), l = Math.min(100, Math.max(1, +limit));
    const [items, total] = await Promise.all([
      Inventory.find(filter).populate('product', 'name category unit price').populate('store', 'name city')
        .sort({ state: 1, store: 1, quantity: 1 }).skip((p - 1) * l).limit(l),
      Inventory.countDocuments(filter),
    ]);
    res.json({ items, total, page: p, pages: Math.ceil(total / l) });
  } catch (e) { next(e); }
});

// Create or update one store's stock of one product (restock, change reorder level, set local price)
router.put('/', async (req, res, next) => {
  try {
    const { store, product, quantity, reorderLevel, price } = req.body;
    const s = await Store.findById(store);
    if (!s) return res.status(404).json({ message: 'Store not found' });
    if (!canAccessStore(req.user, s)) return res.status(403).json({ message: 'You cannot manage this store' });
    if (!(await Product.exists({ _id: product }))) return res.status(404).json({ message: 'Product not found' });

    const set = { state: s.state, zone: s.zone };
    if (quantity !== undefined) set.quantity = Math.max(0, Math.floor(+quantity) || 0);
    if (reorderLevel !== undefined) set.reorderLevel = Math.max(0, Math.floor(+reorderLevel) || 0);
    const update = { $set: set };
    if (price === '' || price === null) update.$unset = { price: 1 };
    else if (price !== undefined) set.price = Math.max(0, +price);

    const row = await Inventory.findOneAndUpdate({ store: s._id, product }, update, { upsert: true, new: true, runValidators: true });
    res.json(row);
  } catch (e) { next(e); }
});

export default router;
