import { Router } from 'express';
import Store from '../models/Store.js';
import { protect, staff, superAdmin } from '../middleware/auth.js';
import { storeScope } from '../utils/scope.js';

const router = Router();

// Public: which store serves this pincode?
router.get('/lookup', async (req, res, next) => {
  try {
    const pin = String(req.query.pincode || '');
    if (!/^\d{6}$/.test(pin)) return res.status(400).json({ message: 'Enter a valid 6-digit pincode' });
    const store = await Store.findOne({ active: true, pincodePrefixes: pin.slice(0, 3) });
    if (!store) return res.status(404).json({ message: "We don't deliver to this pincode yet" });
    res.json(store);
  } catch (e) { next(e); }
});

// Staff: stores they are allowed to see
router.get('/', protect, staff, async (req, res, next) => {
  try { res.json(await Store.find(storeScope(req.user)).sort({ state: 1, city: 1 })); } catch (e) { next(e); }
});

router.post('/', protect, superAdmin, async (req, res, next) => {
  try { res.status(201).json(await Store.create(req.body)); } catch (e) { e.status = 400; next(e); }
});

router.put('/:id', protect, superAdmin, async (req, res, next) => {
  try {
    const s = await Store.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!s) return res.status(404).json({ message: 'Store not found' });
    res.json(s);
  } catch (e) { e.status = 400; next(e); }
});

export default router;
