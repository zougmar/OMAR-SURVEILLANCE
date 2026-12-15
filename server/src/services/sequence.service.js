import { Counter } from '../models/Counter.js';

export async function nextCode(name, prefix) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `${prefix}-${String(counter.seq).padStart(4, '0')}`;
}
