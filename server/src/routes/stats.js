import { Router } from 'express';
import { requireUser } from './auth.js';
import * as stats from '../stats.js';

export const statsRouter = Router();
statsRouter.use(requireUser);

const TYPES = ['tracks', 'artists', 'albums', 'genres'];

statsRouter.get('/top/:type', async (req, res) => {
  if (!TYPES.includes(req.params.type)) return res.status(400).json({ error: `type must be one of ${TYPES.join(', ')}` });
  res.json(await stats.top(req.user, req.params.type, req.query));
});

for (const name of ['summary', 'clock', 'timeline', 'streak', 'skips', 'recent', 'wrapped']) {
  statsRouter.get(`/${name}`, async (req, res) => res.json(await stats[name](req.user._id, req.query)));
}
statsRouter.get('/library', async (req, res) => res.json(await stats.library(req.user, req.query)));
statsRouter.get('/first', async (req, res) => res.json(await stats.firstListened(req.user._id, req.query)));

// Song clips for Wrapped. Spotify no longer gives new apps preview clips, so ask Apple's public iTunes search.
// Only the song and artist name go out, from the server, so Apple never sees who is listening.
const previews = new Map(); // shortcut: per-server memory, empties on restart; fine for a handful of users
statsRouter.get('/preview', async (req, res) => {
  const name = String(req.query.name ?? '').slice(0, 200);
  const artist = String(req.query.artist ?? '').slice(0, 200);
  if (!name.trim() || !artist.trim()) return res.status(400).json({ error: 'name and artist are required' });
  const key = `${name}\n${artist}`.toLowerCase();
  if (!previews.has(key)) {
    try {
      const params = new URLSearchParams({ term: `${artist} ${name}`, entity: 'song', limit: '10' });
      const r = await fetch(`https://itunes.apple.com/search?${params}`, { signal: AbortSignal.timeout(4000) });
      if (!r.ok) return res.json({ url: null }); // rate limited or down: try again next time
      previews.set(key, stats.pickPreview((await r.json()).results ?? [], artist));
    } catch {
      return res.json({ url: null });
    }
  }
  res.json({ url: previews.get(key) });
});
