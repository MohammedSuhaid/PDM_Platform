/**
 * discoveryController.js
 *
 * HTTP layer over discoveryService (Member 3 / Raisa).
 */

import { getDiscoveryFeed } from '../services/discoveryService.js';

export async function getFeed(req, res, next) {
  try {
    const seekerId = req.user._id || req.user.id;
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || undefined;

    const feed = await getDiscoveryFeed(seekerId, { page, pageSize });
    res.status(200).json(feed);
  } catch (err) {
    next(err);
  }
}
