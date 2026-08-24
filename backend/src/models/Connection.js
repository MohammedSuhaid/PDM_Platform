import mongoose from 'mongoose';
const { Schema } = mongoose;

const connectionSchema = new Schema({
  requester: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'declined', 'blocked'],
    default: 'pending',
    index: true
  },
  requesterRole: {
    type: String,
    enum: ['student', 'tutor', 'learner', 'peer', 'Student-Tutor', 'Tutor-Learner', 'Peer', 'Study-Partner'],
    default: 'peer'
  },
  recipientRole: {
    type: String,
    enum: ['student', 'tutor', 'learner', 'peer', 'Student-Tutor', 'Tutor-Learner', 'Peer', 'Study-Partner'],
    default: 'peer'
  },
  relationshipRole: {
    type: String,
    enum: ['student', 'tutor', 'learner', 'peer', 'Student-Tutor', 'Tutor-Learner', 'Peer', 'Study-Partner'],
    default: 'Peer'
  },
  message: { type: String, maxlength: 240 },
  createdAt: { type: Date, default: Date.now, index: true },
  respondedAt: { type: Date }
}, { versionKey: false });

connectionSchema.index({ requester: 1, recipient: 1 }, { unique: true });

export default mongoose.model('Connection', connectionSchema);
