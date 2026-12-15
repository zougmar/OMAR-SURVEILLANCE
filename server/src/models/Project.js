import mongoose from 'mongoose';
import { PROJECT_STATUSES, SERVICE_TYPES } from '@omar/shared';

const projectSchema = new mongoose.Schema(
  {
    projectCode: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    address: {
      line: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
    },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    serviceType: { type: String, enum: Object.values(SERVICE_TYPES), required: true },
    assignedTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null, index: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null, index: true },
    startDate: { type: Date, default: null },
    expectedEndDate: { type: Date, default: null },
    status: {
      type: String,
      enum: Object.values(PROJECT_STATUSES),
      default: PROJECT_STATUSES.PLANNED,
      index: true,
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    checkInToken: { type: String, unique: true, sparse: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const Project = mongoose.model('Project', projectSchema);
