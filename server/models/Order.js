import mongoose from 'mongoose';
const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', required: true },
  storeName: String,
  state: { type: String, index: true },
  zone: String,
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String, price: Number, qty: Number,
  }],
  total: Number,
  address: { name: String, phone: String, line: String, city: String, pincode: String },
  paymentMethod: { type: String, default: 'COD' },
  status: { type: String, enum: ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Placed' },
}, { timestamps: true });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ store: 1, createdAt: -1 });
export default mongoose.model('Order', orderSchema);
