import mongoose from 'mongoose';

const dailyReportSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    localDate: { type: String, required: true },
    summary: { type: String, required: true, trim: true },
    blockers: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

dailyReportSchema.index({ employee: 1, localDate: 1 }, { unique: true });

export const DailyReport = mongoose.model('DailyReport', dailyReportSchema);
