import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    day: {
      type: Number,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Day must be a whole number.',
      },
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
      index: true,
    },
    estimatedMinutes: {
      type: Number,
      required: true,
      min: [0.01, 'Estimated minutes must be positive.'],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    associatedGoal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Goal',
      default: null,
    },
    associatedPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      default: null,
    },
  },
  { timestamps: true },
);

taskSchema.index({ associatedGoal: 1, status: 1 });
taskSchema.index({ associatedPlan: 1 });
taskSchema.index({ dueDate: 1 });

export const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);
export default Task;
