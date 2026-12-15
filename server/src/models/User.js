import mongoose from 'mongoose';
import { LANGUAGE_VALUES, ROLE_VALUES } from '@omar/shared';

const userSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLE_VALUES, required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    preferredLanguage: { type: String, enum: LANGUAGE_VALUES, default: 'fr' },
    lastLogin: { type: Date, default: null },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
