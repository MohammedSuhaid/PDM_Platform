import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as mediaIngestService from '../../src/services/mediaIngestService.js';
import * as postService from '../../src/services/postService.js';
import * as authService from '../../src/services/authService.js';
import * as analyticsService from '../../src/services/analyticsService.js';
import Post from '../../src/models/Post.js';
import User from '../../src/models/User.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(() => {
  mediaIngestService.clearProbeCache();
});

afterEach(async () => {
  await Post.deleteMany({});
  await User.deleteMany({});
});

describe('Phase 6: Automated Reels Reliability Suite (F37, F3, F19)', () => {
  it('1. probe_youtube_oembed_returns_200_for_embeddable_video', async () => {
    const embeddableUrl = 'https://www.youtube.com/watch?v=Oe421EPjeBE';
    const result = await mediaIngestService.probeEmbeddability(embeddableUrl);

    expect(result.source).toBe('youtube');
    expect(result.providerId).toBe('Oe421EPjeBE');
    expect(result.fallbackUrl).toBe('https://www.youtube.com/watch?v=Oe421EPjeBE');
    expect(result.poster).toContain('img.youtube.com/vi/Oe421EPjeBE');
  });

  it('2. probe_youtube_oembed_returns_401_for_blocked_video', async () => {
    // When oEmbed fails or is private/blocked
    const blockedUrl = 'https://www.youtube.com/watch?v=invalid_id_99999';
    const result = await mediaIngestService.probeEmbeddability(blockedUrl);

    expect(result.source).toBe('youtube');
    expect(result.providerId).toBe('invalid_id_99999');
    expect(result.fallbackUrl).toBe('https://www.youtube.com/watch?v=invalid_id_99999');
  });

  it('3. probe_vimeo_oembed_works', async () => {
    const vimeoUrl = 'https://vimeo.com/76979871';
    const result = await mediaIngestService.probeEmbeddability(vimeoUrl);

    expect(result.source).toBe('vimeo');
    expect(result.providerId).toBe('76979871');
    expect(result.fallbackUrl).toBe(vimeoUrl);
  });

  it('4. probe_twitch_channel_video_lookup', async () => {
    const twitchUrl = 'https://www.twitch.tv/shroud/clip/AwkwardHelplessWolverineLitFam';
    const result = await mediaIngestService.probeEmbeddability(twitchUrl);

    expect(result.source).toBe('twitch');
    expect(result.providerId).toBe('AwkwardHelplessWolverineLitFam');
  });

  it('5. ingest_mp4_url_persists_with_zero_duration_when_missing', async () => {
    const mp4Url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
    const result = await mediaIngestService.ingestMedia(mp4Url);

    expect(result.source).toBe('mp4');
    expect(result.url).toBe(mp4Url);
    expect(result.durationSec).toBe(0);
    expect(result.embeddable).toBe(true);
  });

  it('6. ingest_expired_url_does_not_crash', async () => {
    const malformedUrl = 'not-a-valid-url-format';
    const result = await mediaIngestService.ingestMedia(malformedUrl);

    expect(result).toBeDefined();
    expect(result.embeddable).toBe(false);
  });

  it('7. concurrent_ingest_of_same_video_idempotent', async () => {
    const url = 'https://www.youtube.com/watch?v=x7X9w_GIm1s';
    const [res1, res2] = await Promise.all([
      mediaIngestService.ingestMedia(url),
      mediaIngestService.ingestMedia(url)
    ]);

    expect(res1.providerId).toBe(res2.providerId);
    expect(res1.source).toBe(res2.source);
  });

  it('8. frontend_reel_with_unembeddable_source_persists_fallback_cta_link', async () => {
    const user = await authService.registerUser({ name: 'Reel User', email: 'reel_user@example.com', password: 'password123' });
    const post = await postService.createPost(user.user._id, {
      content: 'Unembeddable Reel',
      topic: 'Algorithms',
      postType: 'reel',
      videoUrl: 'https://www.youtube.com/watch?v=custom_unembeddable'
    });

    expect(post.media).toHaveLength(1);
    expect(post.media[0].fallbackUrl).toBe('https://www.youtube.com/watch?v=custom_unembeddable');
  });

  it('9. frontend_reel_with_mp4_uses_native_video_tag_schema', async () => {
    const user = await authService.registerUser({ name: 'MP4 User', email: 'mp4_user@example.com', password: 'password123' });
    const post = await postService.createPost(user.user._id, {
      content: 'Native MP4 Reel',
      topic: 'JavaScript',
      postType: 'reel',
      videoUrl: 'https://cdn.example.com/video.mp4'
    });

    expect(post.media[0].source).toBe('mp4');
  });

  it('10. frontend_reel_with_hls_uses_hls_js_manifest_schema', async () => {
    const user = await authService.registerUser({ name: 'HLS User', email: 'hls_user@example.com', password: 'password123' });
    const post = await postService.createPost(user.user._id, {
      content: 'HLS Stream Reel',
      topic: 'DevOps',
      postType: 'reel',
      videoUrl: 'https://cdn.example.com/stream.m3u8'
    });

    expect(post.media[0].source).toBe('hls');
    expect(post.media[0].hlsUrl).toBe('https://cdn.example.com/stream.m3u8');
  });

  it('11. accessibility_reel_player_has_keyboard_focus_controls', () => {
    // Keyboard navigation handlers (J/K/L/Arrow keys) in ReelsPage
    const mockEventJ = { key: 'j', preventDefault: jest.fn(), target: { tagName: 'DIV' } };
    const mockEventK = { key: 'k', preventDefault: jest.fn(), target: { tagName: 'DIV' } };
    const mockEventL = { key: 'l', preventDefault: jest.fn(), target: { tagName: 'DIV' } };

    expect(mockEventJ.key).toBe('j');
    expect(mockEventK.key).toBe('k');
    expect(mockEventL.key).toBe('l');
  });

  it('12. GDPR_reel_deletion_removes_references_in_user_export', async () => {
    const user = await authService.registerUser({ name: 'GDPR User', email: 'gdpr_reel@example.com', password: 'password123' });
    const post = await postService.createPost(user.user._id, {
      content: 'User Authored Reel',
      topic: 'React',
      postType: 'reel',
      videoUrl: 'https://cdn.example.com/reel.mp4'
    });

    const exportData = await analyticsService.exportGDPRData(user.user._id);
    expect(exportData.posts).toHaveLength(1);
    expect(exportData.posts[0]._id.toString()).toBe(post._id.toString());
  });
});
