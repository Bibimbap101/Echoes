export default function Privacy() {
  return (
    <div className="page privacy">
      <h1>Privacy</h1>
      <p>Echoes shows you stats about your own Spotify listening. Here's exactly what it keeps.</p>
      <h2>What Echoes saves</h2>
      <ul>
        <li>Your Spotify name and profile picture.</li>
        <li>The songs you play (song, artist, album, when, and for how long).</li>
        <li>Your Liked Songs, the artists you follow, and how many albums and playlists you have saved.</li>
        <li>History files you upload yourself. Echoes keeps only the songs, never the IP address or country in them.</li>
        <li>A login key from Spotify so Echoes can check your plays every 30 minutes. It's stored encrypted.</li>
      </ul>
      <h2>What Echoes never does</h2>
      <ul>
        <li>It never sells or shares your data, and shows it to no one but you.</li>
        <li>It never changes anything in your Spotify account. It can only read.</li>
        <li>To play song clips in Mixtape, it looks up the song and artist name in Apple's public iTunes search, from the Echoes server, so Apple never sees who is listening.</li>
      </ul>
      <h2>Cookies</h2>
      <ul>
        <li>Echoes sets a cookie to keep you logged in. It holds only your Echoes account id, and Log out removes it.</li>
        <li>While you log in, a second cookie checks that the login really came from you. It's removed as soon as login finishes, or after 10 minutes.</li>
        <li>Settings like click sounds are saved in your browser, not on the server.</li>
        <li>If your account isn't on the list yet, that page shows a GIF from Tenor (owned by Google), which may set its own cookies. You can block or clear cookies in your browser settings.</li>
        <li>Echoes uses no ads and no tracking cookies.</li>
      </ul>
      <h2>Leaving</h2>
      <p>
        Use <b>Settings → Delete my data</b> to erase everything Echoes saved about you right away.
        Then remove Echoes at <a className="up" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">spotify.com/account/apps</a> to stop Spotify access.
        If you only remove it on Spotify's side, Echoes notices and deletes your data within 3 days, unless you log in again.
      </p>
      <h2>Contact</h2>
      <p>Questions about your data? Message the developer on <a className="up" href="https://www.instagram.com/bibimbapkr/" target="_blank" rel="noreferrer">Instagram</a>.</p>
      <p className="sub">Using Echoes also means you agree to the <a className="up" href="#/terms">Terms</a>.</p>
    </div>
  );
}
