export function objectId(ref, extra = {}) {
  return { type: 'ObjectId', ref, ...extra };
}

export function idOf(value) {
  if (!value) return null;
  return String(value._id || value.id || value);
}
