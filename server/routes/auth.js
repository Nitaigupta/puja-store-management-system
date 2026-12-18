import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, store: u.store, states: u.states });

// Public sign-up always creates a customer. Staff accounts are created by a super admin (or the seed script).
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'customer' });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.password)))
      return res.status(401).json({ message: 'Incorrect email or password' });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

// Dev helper: lists seeded accounts for the login page picker. Off unless DEMO_LOGINS=true.
router.get('/demo-accounts', async (req, res, next) => {
  try {
    if (process.env.DEMO_LOGINS !== 'true') return res.json([]);
    const users = await User.find().populate('store', 'name state').sort({ role: 1, name: 1 }).lean();
    const pw = { super_admin: 'admin123', regional_manager: 'manager123', store_manager: 'manager123', customer: 'customer123' };
    res.json(users.map((u) => ({
      role: u.role, email: u.email, password: pw[u.role],
      label: u.role === 'store_manager' && u.store ? `${u.store.name} (${u.store.state})` : u.role === 'regional_manager' ? (u.states || []).join(', ') : u.name,
    })));
  } catch (e) { next(e); }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
