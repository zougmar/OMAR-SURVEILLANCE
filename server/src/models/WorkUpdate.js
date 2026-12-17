import mongoose from 'mongoose';

const workUpdateSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    notes: { type: String, default: '', trim: true },
    image: {
      key: { type: String },
      mimeType: { type: String },
      size: { type: Number },
      data: { type: Buffer, select: false },
    },
  },
  { timestamps: true },
);

export const WorkUpdate = mongoose.model('WorkUpdate', workUpdateSchema);
