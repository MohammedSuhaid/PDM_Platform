import mongoose from 'mongoose';
import User from '../models/User.js';

export async function clearDefaultAvatars(mongoUri) {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/et_platform';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }

  // Find any user whose avatar is an empty string, or generic placeholder
  const result = await User.updateMany(
    {
      $or: [
        { avatar: '' },
        { avatar: { $regex: /unsplash\.com|dicebear\.com|gravatar\.com|placeholder/i } }
      ]
    },
    {
      $set: { avatar: null }
    }
  );

  console.log(`[Migration] Cleared default/placeholder avatars for ${result.modifiedCount} users.`);
  return result;
}

if (process.argv[1]?.includes('clearDefaultAvatars.js')) {
  clearDefaultAvatars()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
