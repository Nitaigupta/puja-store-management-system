import mongoose from 'mongoose';
// The catalogue: same for every store. Stock lives in Inventory.
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 }, // base price; a store can override it in Inventory
  category: { type: String, required: true, trim: true },
  unit: { type: String, default: 'piece' },
  image: { type: String, default: '' },
}, { timestamps: true });
export default mongoose.model('Product', productSchema);
