import mongoose from 'mongoose';

const TutoringSessionSchema = new mongoose.Schema({
  tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skill: { type: String, required: true },
  status: { type: String, enum: ['requested', 'pending', 'scheduled', 'in-progress', 'completed', 'cancelled'], default: 'pending' },
  scheduledTime: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60 },
  meetingLink: { type: String, default: '' },
  sharedDocContent: { type: String, default: '' },
  feedback: {
    tutorRating: { type: Number, min: 1, max: 5 },
    learnerRating: { type: Number, min: 1, max: 5 },
    comments: { type: String }
  },
  roomId: { type: String, default: '' },
  studentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  skillPointsTransferred: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

TutoringSessionSchema.pre('save', function(next) {
  if (this.learner && (!this.studentIds || this.studentIds.length === 0)) {
    this.studentIds = [this.learner];
  }
  if (!this.roomId && this._id) {
    this.roomId = `room_${this._id}`;
  }
  next();
});

TutoringSessionSchema.virtual('tutorId').get(function() {
  return this.tutor;
}).set(function(v) {
  this.tutor = v;
});

TutoringSessionSchema.virtual('studentId').get(function() {
  return this.learner;
}).set(function(v) {
  this.learner = v;
});

TutoringSessionSchema.set('toJSON', { virtuals: true });
TutoringSessionSchema.set('toObject', { virtuals: true });

TutoringSessionSchema.index({ tutor: 1, status: 1, scheduledTime: 1 });
TutoringSessionSchema.index({ learner: 1, status: 1, scheduledTime: 1 });
TutoringSessionSchema.index({ skill: 1, status: 1 });

export default mongoose.model('TutoringSession', TutoringSessionSchema);

