import mongoose from 'mongoose';
import { LOCATION_SOURCES } from '@omar/shared';

const employeeLocationSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    attendance: { type: mongoose.Schema.Types.ObjectId, ref: 'Attendance', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    accuracy: { type: Number, min: 0, default: null },
    speed: { type: Number, min: 0, default: null },
    heading: { type: Number, min: 0, max: 359.999, default: null },
    recordedAt: { type: Date, required: true },
    receivedAt: { type: Date, default: Date.now },
    source: { type: String, enum: Object.values(LOCATION_SOURCES), default: LOCATION_SOURCES.FOREGROUND },
  },
  { timestamps: false },
);

employeeLocationSchema.index({ employee: 1, recordedAt: -1 });
employeeLocationSchema.index({ attendance: 1, recordedAt: -1 });
employeeLocationSchema.index({ recordedAt: 1 });

export const EmployeeLocation = mongoose.model('EmployeeLocation', employeeLocationSchema);
