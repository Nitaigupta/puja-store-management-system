import { Router } from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Inventory from '../models/Inventory.js';
import Alert from '../models/Alert.js';
import Suggestion from '../models/Suggestion.js';
import Store from '../models/Store.js';
import { protect, staff } from '../middleware/auth.js';
import { andFilter, storeScope, oid, httpError } from '../utils/scope.js';

const router = Router();
router.use(protect, staff);

function parseRange(q) {
  const to = q.to ? new Date(`${q.to}T23:59:59.999+05:30`) : new Date();
  const from = q.from ? new Date(`${q.from}T00:00:00+05:30`) : new Date(to.getTime() - 29 * 864e5);
  if (isNaN(from) || isNaN(to)) throw httpError(400, 'Invalid date range');
  return { from, to };
}
const orderFilter = (req) => {
  const { from, to } = parseRange(req.query);
  const { state, store } = req.query;
  return andFilter(req.user,
    { createdAt: { $gte: from, $lte: to }, status: { $ne: 'Cancelled' } },
    state && { state }, store && mongoose.isValidObjectId(store) && { store: oid(store) });
};

// One call that feeds the whole dashboard. All numbers respect the user's scope.
router.get('/dashboard', async (req, res, next) => {
  try {
    const match = orderFilter(req);
    const group = { revenue: { $sum: '$total' }, orders: { $sum: 1 } };
    const stateFilter = req.query.state && { state: req.query.state };
    const lowInv = [{ $match: andFilter(req.user, stateFilter) }, { $match: { $expr: { $lte: ['$quantity', '$reorderLevel'] } } }];

    const [kpi, byState, byStore, topProducts, daily, lowByState, openAlerts, pending, stores] = await Promise.all([
      Order.aggregate([{ $match: match }, { $group: { _id: null, ...group } }]),
      Order.aggregate([{ $match: match }, { $group: { _id: '$state', ...group } }, { $sort: { revenue: -1 } }]),
      Order.aggregate([{ $match: match }, { $group: { _id: '$store', name: { $first: '$storeName' }, state: { $first: '$state' }, ...group } }, { $sort: { revenue: -1 } }, { $limit: 8 }]),
      Order.aggregate([{ $match: match }, { $unwind: '$items' },
        { $group: { _id: '$items.name', units: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
        { $sort: { units: -1 } }, { $limit: 8 }]),
      Order.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } }, ...group } }, { $sort: { _id: 1 } }]),
      Inventory.aggregate([...lowInv, { $group: { _id: '$state', items: { $sum: 1 } } }, { $sort: { items: -1 } }]),
      Alert.countDocuments(andFilter(req.user, { open: true }, stateFilter)),
      Suggestion.countDocuments(andFilter(req.user, { status: 'pending' }, stateFilter)),
      Store.countDocuments({ $and: [storeScope(req.user), stateFilter].filter(Boolean) }),
    ]);
    const k = kpi[0] || { revenue: 0, orders: 0 };
    res.json({
      kpis: {
        revenue: k.revenue, orders: k.orders, avgOrder: k.orders ? k.revenue / k.orders : 0,
        stores, lowStockItems: lowByState.reduce((n, r) => n + r.items, 0), openAlerts, pendingSuggestions: pending,
      },
      byState, byStore, topProducts, daily, lowByState,
    });
  } catch (e) { next(e); }
});

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
router.get('/orders.csv', async (req, res, next) => {
  try {
    const orders = await Order.find(orderFilter(req)).sort({ createdAt: -1 }).limit(5000).populate('user', 'name email').lean();
    const head = ['Order ID', 'Date', 'Store', 'State', 'Customer', 'Email', 'Items', 'Total', 'Status'];
    const rows = orders.map((o) => [
      o._id, o.createdAt.toISOString(), o.storeName, o.state, o.user?.name, o.user?.email,
      o.items.map((i) => `${i.name} x${i.qty}`).join('; '), o.total, o.status,
    ].map(csv).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.send([head.map(csv).join(','), ...rows].join('\n'));
  } catch (e) { next(e); }
});

export default router;
