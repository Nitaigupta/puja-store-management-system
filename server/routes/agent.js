import { Router } from 'express';
import Alert from '../models/Alert.js';
import Suggestion from '../models/Suggestion.js';
import Inventory from '../models/Inventory.js';
import Store from '../models/Store.js';
import { protect, staff } from '../middleware/auth.js';
import { andFilter, canAccessStore, httpError } from '../utils/scope.js';
import { runScan } from '../services/alerts.js';
import { briefing, briefingText, narrative, chat, aiEnabled } from '../services/agent.js';

const router = Router();
router.use(protect, staff);

router.get('/briefing', async (req, res, next) => {
  try {
    const b = await briefing(req.user);
    res.json({ ...b, text: briefingText(b), narrative: await narrative(b), aiEnabled: aiEnabled() });
  } catch (e) { next(e); }
});

router.post('/chat', async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim().slice(0, 1000);
    if (!message) throw httpError(400, 'Type a question first');
    res.json(await chat(req.user, message, req.body.history || []));
  } catch (e) { next(e); }
});

router.get('/alerts', async (req, res, next) => {
  try {
    const { state, severity } = req.query;
    const filter = andFilter(req.user, { open: true }, state && { state }, severity && { severity });
    res.json(await Alert.find(filter).sort({ severity: 1, daysLeft: 1 }).limit(300));
  } catch (e) { next(e); }
});

router.post('/scan', async (req, res, next) => {
  try { res.json(await runScan()); } catch (e) { next(e); }
});

router.get('/suggestions', async (req, res, next) => {
  try {
    const status = req.query.status || 'pending';
    res.json(await Suggestion.find(andFilter(req.user, { status })).sort({ createdAt: -1 }).limit(200));
  } catch (e) { next(e); }
});

// A person decides. The agent never changes stock by itself.
router.post('/suggestions/:id/:decision', async (req, res, next) => {
  try {
    const { id, decision } = req.params;
    if (!['approve', 'reject'].includes(decision)) throw httpError(400, 'Unknown action');
    const s = await Suggestion.findOne({ _id: id, status: 'pending' });
    if (!s) throw httpError(404, 'This suggestion was already handled');

    const dest = await Store.findById(s.store);
    if (!dest || !canAccessStore(req.user, dest)) throw httpError(403, 'This suggestion is outside your region');

    if (decision === 'approve' && s.type === 'TRANSFER') {
      const source = await Store.findById(s.fromStore);
      if (!source || !canAccessStore(req.user, source))
        throw httpError(403, 'This transfer takes stock from a store outside your region. A super admin must approve it.');
      const taken = await Inventory.findOneAndUpdate(
        { store: s.fromStore, product: s.product, quantity: { $gte: s.qty } }, { $inc: { quantity: -s.qty } });
      if (!taken) throw httpError(409, 'The source store no longer has enough stock. Run a new scan.');
      await Inventory.findOneAndUpdate(
        { store: s.store, product: s.product },
        { $inc: { quantity: s.qty }, $setOnInsert: { state: dest.state, zone: dest.zone, reorderLevel: 10 } },
        { upsert: true });
    }
    // REORDER approval records that a purchase order was raised; stock is added later from the Inventory page.
    s.status = decision === 'approve' ? 'approved' : 'rejected';
    s.decidedBy = req.user._id; s.decidedByName = req.user.name; s.decidedAt = new Date();
    await s.save();
    if (decision === 'approve') await runScan();
    res.json(s);
  } catch (e) { next(e); }
});

export default router;
