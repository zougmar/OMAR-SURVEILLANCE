import mongoose from 'mongoose';
import { ATTENDANCE_STATUSES, TRACKING_STATUSES } from '@omar/shared';

const pointSchema = new mongoose.Schema(
  {
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
    accuracy: { type: Number, min: 0 },
  },
  { _id: false },
);

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    localDate: { type: String, required: true },
    checkInAt: { type: Date, required: true },
    checkOutAt: { type: Date, default: null },
    checkInLocation: { type: pointSchema, default: undefined },
    checkOutLocation: { type: pointSchema, default: undefined },
    status: { type: String, enum: Object.values(ATTENDANCE_STATUSES), required: true },
    locationSharingActive: { type: Boolean, default: false },
    checkInSite: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    checkInSiteTitle: { type: String, default: '', trim: true },
    checkInSiteCode: { type: String, default: '', trim: true },
    trackingStatus: {
      type: String,
      enum: Object.values(TRACKING_STATUSES),
      default: TRACKING_STATUSES.INACTIVE,
    },
  },
  { timestamps: true },
);

attendanceSchema.index({ employee: 1, localDate: 1 }, { unique: true });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
