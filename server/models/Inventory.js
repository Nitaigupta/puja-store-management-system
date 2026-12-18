import mongoose from 'mongoose';
// One row per (store, product): how many units this store has
const inventorySchema = new mongoose.Schema({
  store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
  state: { type: String, required: true, index: true }, // copied from the store for fast filtering
  zone: { type: String },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, default: 0, min: 0 },
  reorderLevel: { type: Number, default: 10, min: 0 },
  price: { type: Number, min: 0 }, // optional local price
}, { timestamps: true });
inventorySchema.index({ store: 1, product: 1 }, { unique: true });
export default mongoose.model('Inventory', inventorySchema);
