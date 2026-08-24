import mongoose from 'mongoose';

const TutoringSessionSchema = new mongoose.Schema({
  tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skill: { type: String, required: true },
  status: { type: String, enum: ['requested', 'scheduled', 'in-progress', 'completed', 'cancelled'], default: 'requested' },
  scheduledTime: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60 },
  meetingLink: { type: String, default: '' },
  sharedDocContent: { type: String, default: '' },
  feedback: {
    tutorRating: { type: Number, min: 1, max: 5 },
    learnerRating: { type: Number, min: 1, max: 5 },
    comments: { type: String }
  },
  skillPointsTransferred: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

TutoringSessionSchema.index({ tutor: 1, status: 1, scheduledTime: 1 });
TutoringSessionSchema.index({ learner: 1, status: 1, scheduledTime: 1 });
TutoringSessionSchema.index({ skill: 1, status: 1 });

export default mongoose.model('TutoringSession', TutoringSessionSchema);
