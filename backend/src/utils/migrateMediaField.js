import mongoose from 'mongoose';
import Post from '../models/Post.js';
import logger from './logger.js';

export function mapLegacyType(type) {
  if (!type) return 'mp4';
  const t = type.toLowerCase();
  if (t.includes('youtube')) return 'youtube';
  if (t.includes('vimeo')) return 'vimeo';
  if (t.includes('twitch')) return 'twitch';
  if (t.includes('hls') || t.includes('m3u8')) return 'hls';
  if (t.includes('image') || t.includes('png') || t.includes('jpg') || t.includes('jpeg')) return 'image';
  if (t.includes('pdf') || t.includes('doc') || t.includes('file')) return 'file';
  return 'mp4';
}

export async function migratePostsMedia() {
  const posts = await Post.find({});
  let modifiedCount = 0;

  for (const post of posts) {
    let changed = false;

    // Handle legacy videoUrl if media is empty
    if (post.videoUrl && (!post.media || post.media.length === 0)) {
      post.media = [{
        source: post.videoUrl.includes('youtu') ? 'youtube' : 'mp4',
        url: post.videoUrl,
        fallbackUrl: post.videoUrl,
        embeddable: true,
        status: 'unverified',
        probedAt: new Date()
      }];
      changed = true;
    } else if (post.media && post.media.length > 0) {
      post.media = post.media.map(m => {
        const source = m.source || mapLegacyType(m.type);
        return {
          source,
          url: m.url || post.videoUrl || '',
          providerId: m.providerId || '',
          embeddable: m.embeddable !== undefined ? m.embeddable : true,
          poster: m.poster || '',
          durationSec: m.durationSec || 0,
          hlsUrl: m.hlsUrl || '',
          mime: m.mime || (source === 'mp4' ? 'video/mp4' : ''),
          sizeBytes: m.sizeBytes || 0,
          fallbackUrl: m.fallbackUrl || m.url || '',
          status: m.status || 'unverified',
          probedAt: m.probedAt || new Date()
        };
      });
      changed = true;
    }

    if (changed) {
      await post.save();
      modifiedCount++;
    }
  }

  logger.info(`Migrated ${modifiedCount} posts to new discriminated union media[] format.`);
  return modifiedCount;
}

if (process.argv[1]?.includes('migrateMediaField.js')) {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/et_platform';
  mongoose.connect(uri).then(async () => {
    await migratePostsMedia();
    process.exit(0);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
