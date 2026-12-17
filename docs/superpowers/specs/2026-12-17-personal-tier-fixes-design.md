# Personal-tier compliance fixes (due Jan 7, 2027)

**Why:** Spotify's new Developer Terms apply to existing apps from Jan 7, 2027. Echoes stays on the Personal tier (no registered business yet), so this covers only what that tier needs.

**Goals**
- Users can delete all their data themselves (Terms §V: easy disconnect, delete within 5 days).
- A Terms page with Spotify's 5 required end-user points, plus the privacy policy linked *before* login.
- Privacy page lists contact, cookies (login cookie, Tenor GIF), and the delete button.
- Rename the user-facing word "Wrapped" (a Spotify feature name) to "Mixtape".

**Non-goals:** new theme (waiting on Spotify's notice), auto-clearing old song info, changing iTunes song clips, Business tier.

**Approaches considered (delete confirm)**
- A: tap twice; second tap turns red, resets after 4s. **Picked**: small, matches the app's quick feel.
- B: dialog where you type DELETE. Safer against slips, more UI.

**Design**
- `POST /api/auth/delete` (requires login): deletes the user's Play, LikedSong rows and User row, clears the `uid` cookie. Shared Track/Artist cache is not personal and stays. Spotify has no app-side revoke, so the UI points to spotify.com/account/apps.
- Settings → Account: "Delete my data" button (option A), plus a Terms link.
- `Terms.jsx`, reachable logged out like Privacy (`#/terms`). Login screen line: "By logging in, you agree to the Terms and Privacy policy."
- Rename: visible text only. Internal ids, API route `/stats/wrapped` and URL `#/wrapped` stay so saved start-page settings keep working.
