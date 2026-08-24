import mongoose from 'mongoose';

const ExamSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  durationMinutes: { type: Number, default: 60 },
  questions: [{
    questionText: { type: String, required: true },
    type: { type: String, enum: ['mcq', 'short_answer', 'code'], default: 'mcq' },
    options: [{ type: String }],
    correctAnswer: { type: String },
    points: { type: Number, default: 10 }
  }],
  examinees: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['invited', 'in-progress', 'submitted', 'flagged'], default: 'invited' },
    score: { type: Number },
    infractionCount: { type: Number, default: 0 },
    infractions: [{
      type: { type: String },
      timestamp: { type: Date, default: Date.now },
      details: { type: String }
    }],
    answers: [{
      questionIndex: { type: Number },
      answer: { type: String }
    }],
    submittedAt: { type: Date }
  }],
  startTime: { type: Date },
  endTime: { type: Date },
  isPublished: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Exam', ExamSchema);
