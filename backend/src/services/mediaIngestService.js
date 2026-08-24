import logger from '../utils/logger.js';
import Post from '../models/Post.js';

// In-memory 6-hour TTL cache for oEmbed & HEAD probe results
const probeCache = new Map();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export function extractYouTubeId(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('?')[0];
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) {
        return u.pathname.split('/')[2];
      }
      return u.searchParams.get('v') || '';
    }
  } catch (_e) {
    const match = urlStr.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? match[1] : '';
  }
  return '';
}

export function extractVimeoId(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.pathname.split('/').filter(Boolean).pop() || '';
  } catch (_e) {
    return '';
  }
}

export function extractTwitchSlug(urlStr) {
  try {
    const u = new URL(urlStr);
    const parts = u.pathname.split('/').filter(Boolean);
    const clipIndex = parts.indexOf('clip');
    if (clipIndex !== -1 && parts[clipIndex + 1]) {
      return parts[clipIndex + 1];
    }
    return parts[parts.length - 1] || '';
  } catch (_e) {
    return '';
  }
}

export async function probeEmbeddability(url) {
  if (!url || typeof url !== 'string') {
    return { embeddable: false, provider: 'unknown', source: 'unknown', status: 'unverified', fallbackUrl: '' };
  }

  const cached = probeCache.get(url);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const u = new URL(url);

    // 1. YouTube Provider
    if (/(youtube\.com|youtu\.be)/i.test(u.hostname)) {
      const id = extractYouTubeId(url);
      const fallbackUrl = `https://www.youtube.com/watch?v=${id}`;
      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`;

      let embeddable = false;
      let status = 'blocked';
      let title = '';
      const poster = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

      try {
        const timeoutSignal = AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
        const res = await fetch(oembedUrl, { method: 'GET', signal: timeoutSignal });
        if (res.ok) {
          const data = await res.json();
          title = data.title || '';
          embeddable = true;
          status = 'live';
        } else if (res.status === 401 || res.status === 403) {
          embeddable = false;
          status = 'blocked';
        } else {
          embeddable = false;
          status = 'broken';
        }
      } catch (err) {
        logger.warn(`oEmbed probe timeout/error for ${url}: ${err.message}`);
        // If timeout or network glitch, fall back gracefully
        embeddable = false;
        status = 'unverified';
      }

      const result = {
        source: 'youtube',
        provider: 'youtube',
        url,
        providerId: id,
        embeddable,
        status,
        fallbackUrl,
        poster,
        durationSec: 0,
        title,
        probedAt: new Date()
      };

      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    // 2. Vimeo Provider
    if (/vimeo\.com/i.test(u.hostname)) {
      const id = extractVimeoId(url);
      const oembedUrl = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`;
      let embeddable = false;
      let status = 'blocked';
      let poster = '';

      try {
        const timeoutSignal = AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
        const res = await fetch(oembedUrl, { signal: timeoutSignal });
        if (res.ok) {
          const data = await res.json();
          poster = data.thumbnail_url || '';
          embeddable = true;
          status = 'live';
        } else {
          embeddable = false;
          status = res.status === 401 || res.status === 403 ? 'blocked' : 'broken';
        }
      } catch (err) {
        logger.warn(`Vimeo oEmbed probe error for ${url}: ${err.message}`);
        status = 'unverified';
      }

      const result = {
        source: 'vimeo',
        provider: 'vimeo',
        url,
        providerId: id,
        embeddable,
        status,
        fallbackUrl: url,
        poster,
        durationSec: 0,
        probedAt: new Date()
      };

      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    // 3. Twitch Clips
    if (/twitch\.tv/i.test(u.hostname)) {
      const slug = extractTwitchSlug(url);
      const result = {
        source: 'twitch',
        provider: 'twitch',
        url,
        providerId: slug,
        embeddable: true,
        status: 'live',
        fallbackUrl: url,
        poster: '',
        durationSec: 0,
        probedAt: new Date()
      };
      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    // 4. HLS Adaptive Bitrate Stream (.m3u8)
    if (/\.m3u8(\?|$)/i.test(u.pathname)) {
      let embeddable = true;
      let status = 'live';
      try {
        const timeoutSignal = AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
        const res = await fetch(url, { method: 'HEAD', signal: timeoutSignal });
        if (!res.ok && res.status !== 405) {
          status = 'broken';
          embeddable = false;
        }
      } catch (_e) {
        status = 'unverified';
      }

      const result = {
        source: 'hls',
        provider: 'hls',
        url,
        hlsUrl: url,
        embeddable,
        status,
        fallbackUrl: url,
        poster: '',
        durationSec: 0,
        mime: 'application/x-mpegURL',
        probedAt: new Date()
      };
      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    // 5. Direct MP4 / WebM / Quicktime (.mp4, .webm, .mov)
    if (/\.(mp4|webm|mov)(\?|$)/i.test(u.pathname) || u.hostname.includes('cloudinary.com')) {
      const isCloudinary = u.hostname.includes('cloudinary.com');
      let status = 'live';
      let embeddable = true;
      let sizeBytes = 0;
      let mime = 'video/mp4';

      try {
        const timeoutSignal = AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined;
        const headRes = await fetch(url, { method: 'HEAD', signal: timeoutSignal });
        if (headRes.ok || headRes.status === 206) {
          status = 'live';
          embeddable = true;
          sizeBytes = parseInt(headRes.headers.get('content-length') || '0', 10);
          mime = headRes.headers.get('content-type') || 'video/mp4';
        } else if (headRes.status === 403 || headRes.status === 404) {
          status = 'broken';
          embeddable = false;
        }
      } catch (_e) {
        // network probe error
        status = 'unverified';
      }

      const result = {
        source: isCloudinary ? 'cloudinary' : 'mp4',
        provider: 'mp4',
        url,
        embeddable,
        status,
        fallbackUrl: url,
        poster: '',
        mime,
        sizeBytes,
        durationSec: 0,
        probedAt: new Date()
      };
      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    // 6. Generic Images & Files
    if (/\.(png|jpg|jpeg|gif|webp|svg)(\?|$)/i.test(u.pathname)) {
      const result = {
        source: 'image',
        provider: 'image',
        url,
        embeddable: true,
        status: 'live',
        fallbackUrl: url,
        probedAt: new Date()
      };
      probeCache.set(url, { data: result, timestamp: Date.now() });
      return result;
    }

    return {
      source: 'mp4',
      provider: 'unknown',
      url,
      embeddable: false,
      status: 'unverified',
      fallbackUrl: url,
      poster: '',
      durationSec: 0,
      probedAt: new Date()
    };
  } catch (e) {
    return {
      source: 'mp4',
      provider: 'unknown',
      url,
      embeddable: false,
      status: 'broken',
      fallbackUrl: url,
      poster: '',
      durationSec: 0,
      probedAt: new Date(),
      error: e.message
    };
  }
}

export async function ingestMedia(rawUrl) {
  return await probeEmbeddability(rawUrl);
}

export async function ingestPostMedia(postId) {
  const post = await Post.findById(postId);
  if (!post || !post.media || post.media.length === 0) return null;

  for (let i = 0; i < post.media.length; i++) {
    const probe = await probeEmbeddability(post.media[i].url);
    post.media[i].status = probe.status;
    post.media[i].embeddable = probe.embeddable;
    post.media[i].fallbackUrl = probe.fallbackUrl || post.media[i].url;
    post.media[i].probedAt = new Date();
    if (probe.poster && !post.media[i].poster) post.media[i].poster = probe.poster;
  }

  await post.save();
  return post;
}

export async function reProbeCron() {
  try {
    const brokenOrUnverified = await Post.find({
      'media.status': { $in: ['unverified', 'broken'] }
    }).limit(50);

    for (const post of brokenOrUnverified) {
      await ingestPostMedia(post._id);
    }
  } catch (err) {
    logger.error(`reProbeCron error: ${err.message}`);
  }
}

export function clearProbeCache() {
  probeCache.clear();
}
