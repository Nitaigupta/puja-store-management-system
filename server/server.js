import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import storeRoutes from './routes/stores.js';
import productRoutes from './routes/products.js';
import inventoryRoutes from './routes/inventory.js';
import orderRoutes from './routes/orders.js';
import reportRoutes from './routes/reports.js';
import agentRoutes from './routes/agent.js';
import { runScan } from './services/alerts.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/agent', agentRoutes);

app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Something went wrong' });
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(port, () => console.log(`API running on http://localhost:${port}`));
    // Background stock scan. At larger scale, move this to a job queue (e.g. BullMQ + Redis).
    const scan = () => runScan().then((r) => console.log('Stock scan:', r)).catch((e) => console.error('Scan failed:', e.message));
    scan();
    setInterval(scan, (+process.env.SCAN_INTERVAL_MIN || 30) * 60 * 1000);
  })
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
