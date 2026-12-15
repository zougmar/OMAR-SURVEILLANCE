import mongoose from 'mongoose';
import { EMPLOYMENT_STATUSES } from '@omar/shared';

const employeeSchema = new mongoose.Schema(
  {
    employeeCode: { type: String, required: true, unique: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    jobTitle: { type: String, required: true, trim: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null, index: true },
    employmentStatus: {
      type: String,
      enum: Object.values(EMPLOYMENT_STATUSES),
      default: EMPLOYMENT_STATUSES.ACTIVE,
      index: true,
    },
    profileImage: { type: String, default: null },
    profileImageData: { type: Buffer, default: null, select: false },
    profileImageType: { type: String, default: null, select: false },
    hireDate: { type: Date, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

employeeSchema.index({ user: 1 }, { unique: true, sparse: true });

export const Employee = mongoose.model('Employee', employeeSchema);
