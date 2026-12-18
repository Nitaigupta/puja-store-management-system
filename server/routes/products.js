import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import { protect, superAdmin } from '../middleware/auth.js';
import { escapeRx } from '../utils/scope.js';

const router = Router();
const sorts = { newest: { createdAt: -1 }, 'price-asc': { price: 1 }, 'price-desc': { price: -1 }, name: { name: 1 } };

// Attach this store's stock and price to each product
async function withStore(products, storeId) {
  if (!storeId || !mongoose.isValidObjectId(storeId)) return products;
  const rows = await Inventory.find({ store: storeId, product: { $in: products.map((p) => p._id) } });
  const byProduct = new Map(rows.map((r) => [String(r.product), r]));
  return products.map((p) => {
    const inv = byProduct.get(String(p._id));
    return { ...p, stock: inv ? inv.quantity : 0, price: inv?.price ?? p.price };
  });
}

router.get('/', async (req, res, next) => {
  try {
    const { q, category, sort = 'newest', page = 1, limit = 12, storeId } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(escapeRx(q), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
    }
    if (category && category !== 'All') filter.category = category;
    const p = Math.max(1, +page), l = Math.min(48, Math.max(1, +limit));
    const [found, total] = await Promise.all([
      Product.find(filter).sort(sorts[sort] || sorts.newest).skip((p - 1) * l).limit(l).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ items: await withStore(found, storeId), total, page: p, pages: Math.ceil(total / l) });
  } catch (e) { next(e); }
});

router.get('/categories', async (req, res, next) => {
  try { res.json(await Product.distinct('category')); } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const p = await Product.findById(req.params.id).lean();
    if (!p) return res.status(404).json({ message: 'Product not found' });
    res.json((await withStore([p], req.query.storeId))[0]);
  } catch (e) { next(e); }
});

// Catalogue changes affect every store, so only the super admin can make them
router.post('/', protect, superAdmin, async (req, res, next) => {
  try { res.status(201).json(await Product.create(req.body)); } catch (e) { e.status = 400; next(e); }
});

router.put('/:id', protect, superAdmin, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: 'Product not found' });
    res.json(p);
  } catch (e) { e.status = 400; next(e); }
});

router.delete('/:id', protect, superAdmin, async (req, res, next) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ message: 'Product not found' });
    await Inventory.deleteMany({ product: p._id });
    res.json({ message: 'Product deleted' });
  } catch (e) { next(e); }
});

export default router;
