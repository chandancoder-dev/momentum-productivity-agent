import mongoose from 'mongoose';

const planSchema = new mongoose.Schema({
  goalSummary: {
    type: String,
    required: true,
    trim: true,
  },
  planTitle: {
    type: String,
    required: true,
    trim: true,
  },
  languageCode: {
    type: String,
    enum: ['en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'mr-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'od-IN'],
    default: null,
  },
  deadline: {
    type: Date,
    default: null,
  },
  tasks: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
  ],
  nextAction: {
    type: String,
    required: true,
    trim: true,
  },
  encouragement: {
    type: String,
    required: true,
    trim: true,
  },
  associatedGoal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Goal',
    default: null,
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
  idempotencyKey: {
    type: String,
    select: false,
  },
});

planSchema.index({ associatedGoal: 1, generatedAt: -1 });
planSchema.index({ generatedAt: -1 });
planSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const Plan = mongoose.models.Plan || mongoose.model('Plan', planSchema);
export default Plan;
