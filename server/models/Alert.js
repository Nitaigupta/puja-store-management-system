import mongoose from 'mongoose';
// Created by the stock scanner. One open alert per (store, product).
const alertSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
  storeName: String,
  state: { type: String, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: String,
  kind: { type: String, enum: ['STOCKOUT', 'LOW', 'FORECAST'] },
  severity: { type: String, enum: ['critical', 'high', 'medium'] },
  quantity: Number,
  reorderLevel: Number,
  velocity: Number, // units sold per day (festival-adjusted)
  daysLeft: Number,
  message: String,
  open: { type: Boolean, default: true, index: true },
}, { timestamps: true });
export default mongoose.model('Alert', alertSchema);
