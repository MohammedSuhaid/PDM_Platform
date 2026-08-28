import mongoose from 'mongoose';

const ExamSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  invigilators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  durationMinutes: { type: Number, default: 60 },
  questions: [{
    questionText: { type: String, required: true },
    type: { type: String, enum: ['mcq', 'short_answer', 'code', 'writing', 'form'], default: 'mcq' },
    options: [{ type: String }],
    correctAnswer: { type: String },
    starterCode: { type: String, default: '' },
    language: { type: String, default: 'javascript' },
    prompt: { type: String, default: '' },
    formFields: [{ label: String, inputType: String, options: [String] }],
    points: { type: Number, default: 10 }
  }],
  examinees: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['invited', 'in-progress', 'submitted', 'flagged', 'expelled', 'graded'], default: 'invited' },
    score: { type: Number },
    grade: { type: Number },
    feedback: { type: String, default: '' },
    gradedAt: { type: Date },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    infractionCount: { type: Number, default: 0 },
    infractions: [{
      type: { type: String },
      timestamp: { type: Date, default: Date.now },
      details: { type: String }
    }],
    answers: [{
      questionIndex: { type: Number },
      answer: { type: mongoose.Schema.Types.Mixed }
    }],
    submittedAt: { type: Date }
  }],
  startTime: { type: Date },
  endTime: { type: Date },
  isPublished: { type: Boolean, default: false },
  isLaunched: { type: Boolean, default: false },
  launchedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Exam', ExamSchema);
