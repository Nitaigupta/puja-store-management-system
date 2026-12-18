import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  // customer | store_manager (one store) | regional_manager (some states) | super_admin (all India)
  role: { type: String, enum: ['customer', 'store_manager', 'regional_manager', 'super_admin'], default: 'customer' },
  store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
  states: [String],
}, { timestamps: true });
export default mongoose.model('User', userSchema);
