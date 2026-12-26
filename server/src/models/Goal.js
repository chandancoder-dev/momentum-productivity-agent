import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    deadline: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

goalSchema.index({ status: 1, updatedAt: -1 });

export const Goal = mongoose.models.Goal || mongoose.model('Goal', goalSchema);
export default Goal;
