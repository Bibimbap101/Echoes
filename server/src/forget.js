import { User } from './models/User.js';
import { Play } from './models/Play.js';
import { LikedSong } from './models/LikedSong.js';

// Spotify's terms: delete a user's data within 5 days of disconnecting. 3 days leaves room for a missed cron run.
const REVOKED_GRACE_MS = 3 * 24 * 3600_000;

// Track/Artist are shared song info, not personal, so they stay.
export async function deleteUserData(userId) {
  await Promise.all([Play.deleteMany({ userId }), LikedSong.deleteMany({ userId })]);
  await User.deleteOne({ _id: userId }); // last, so a failed delete can be retried while still logged in
  await Play.deleteMany({ userId }); // catches a poll that was mid-save
}

// People who removed Echoes at spotify.com/account/apps (refresh says invalid_grant) and never came back.
export async function forgetRevoked() {
  const gone = await User.find({ revokedAt: { $lt: new Date(Date.now() - REVOKED_GRACE_MS) } }, '_id');
  for (const { _id } of gone) await deleteUserData(_id);
  return gone.length;
}
