import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    leader: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

teamSchema.index({ members: 1 });

export const Team = mongoose.model('Team', teamSchema);
