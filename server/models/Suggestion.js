import mongoose from 'mongoose';
// An action the agent recommends. Nothing happens until a person approves it.
const suggestionSchema = new mongoose.Schema({
  type: { type: String, enum: ['TRANSFER', 'REORDER'], required: true },
  store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true }, // the store that needs stock
  storeName: String,
  state: { type: String, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: String,
  fromStore: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' }, // TRANSFER only
  fromStoreName: String,
  qty: { type: Number, required: true, min: 1 },
  reason: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decidedByName: String,
  decidedAt: Date,
}, { timestamps: true });
export default mongoose.model('Suggestion', suggestionSchema);
