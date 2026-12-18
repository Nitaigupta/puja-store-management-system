import mongoose from 'mongoose';
const storeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  state: { type: String, required: true, index: true },
  zone: { type: String, enum: ['North', 'South', 'East', 'West', 'Central', 'North-East'], required: true },
  city: { type: String, required: true },
  address: { type: String, default: '' },
  // First 3 digits of the pincodes this store delivers to, e.g. ['226', '227']
  pincodePrefixes: { type: [String], index: true },
  active: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.model('Store', storeSchema);
