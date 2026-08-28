import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  type: {
    type: String,
    enum: [
      'system_update',
      'post_like',
      'post_comment',
      'post_share',
      'connection_request',
      'connection_accepted',
      'session_booked',
      'session_scheduled',
      'session_completed',
      'session_cancelled',
      'exam_launched',
      'exam_invite',
      'exam_graded',
      'invigilator_assigned',
      'exam_warning'
    ],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  entityType: {
    type: String,
    enum: ['post', 'explanation', 'session', 'connection', 'system', 'exam'],
    default: 'system'
  },
  url: {
    type: String,
    default: '/'
  },
  read: {
    type: Boolean,
    default: false,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Compound index for optimized inbox retrieval and unread counters
NotificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', NotificationSchema);
export default Notification;
