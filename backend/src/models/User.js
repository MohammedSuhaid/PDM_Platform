import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'tutor', 'learner', 'admin'], default: 'student' },
  roles: [{ type: String, enum: ['student', 'tutor', 'learner', 'admin'] }],
  bio: { type: String, default: '' },
  avatar: { type: String, default: null },
  skillsTeach: [{ type: String }],
  skillsLearn: [{ type: String }],
  weeklyAvailability: [{
    day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
    startTime: { type: String },
    endTime: { type: String }
  }],
  reputation: {
    elo: { type: Number, default: 1200 },
    ratingCount: { type: Number, default: 0 },
    badges: [{ type: String }]
  },
  tokenBalance: { type: Number, default: 100 },
  preferences: { type: mongoose.Schema.Types.Mixed, default: () => ({ hasCompletedOnboarding: false, topics: [] }) },
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
  privileges: [{
    name: { type: String },
    expiresAt: { type: Date }
  }],
  isAcceptingSessions: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

UserSchema.index({ isAcceptingSessions: 1 });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', UserSchema);
