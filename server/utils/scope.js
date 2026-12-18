import mongoose from 'mongoose';

const oid = (v) => new mongoose.Types.ObjectId(String(v));
export const escapeRx = (s) => String(s).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const httpError = (status, message) => Object.assign(new Error(message), { status });

// Which records a staff user may see. Every scoped collection (Inventory, Order, Alert,
// Suggestion) stores both `store` and `state`, so one filter works for all of them.
export function scopeFilter(user) {
  if (user.role === 'super_admin') return {};
  if (user.role === 'regional_manager') return { state: { $in: user.states || [] } };
  return { store: user.store ? oid(user.store) : null };
}

// Same idea for the Store collection itself
export function storeScope(user) {
  if (user.role === 'super_admin') return {};
  if (user.role === 'regional_manager') return { state: { $in: user.states || [] } };
  return { _id: user.store ? oid(user.store) : null };
}

// Combine the user's scope with extra conditions (falsy extras are ignored)
export const andFilter = (user, ...extras) => ({ $and: [scopeFilter(user), ...extras.filter(Boolean)] });

export function inScope(user, doc) {
  if (user.role === 'super_admin') return true;
  if (user.role === 'regional_manager') return (user.states || []).includes(doc.state);
  return String(doc.store) === String(user.store);
}
export const canAccessStore = (user, store) => inScope(user, { store: store._id, state: store.state });
export { oid };
