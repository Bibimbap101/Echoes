// Spotify's Developer Terms (Section V) require these points in an agreement people accept before using Echoes.
export default function Terms() {
  return (
    <div className="page privacy">
      <h1>Terms</h1>
      <p>By logging in to Echoes, you agree to these terms. Please read them along with the <a className="up" href="#/privacy">Privacy</a> page.</p>
      <h2>What Echoes is</h2>
      <ul>
        <li>Echoes is a free, personal project that shows you stats about your own Spotify listening.</li>
        <li>Echoes is not made, endorsed or supported by Spotify.</li>
      </ul>
      <h2>No promises</h2>
      <ul>
        <li>Echoes is given "as is". It makes no promises on behalf of Spotify, and it gives no warranties of any kind about Spotify's service, platform or content, including any implied warranties of merchantability, fitness for a particular purpose and non-infringement.</li>
        <li>The developer of Echoes is responsible for Echoes. Spotify and other third parties are not liable for it.</li>
      </ul>
      <h2>What you may not do</h2>
      <ul>
        <li>Change or make new works based on Spotify's platform, service or content.</li>
        <li>Decompile, reverse-engineer or disassemble Spotify's platform, service or content, as far as the law allows.</li>
      </ul>
      <h2>Spotify's rights</h2>
      <ul>
        <li>Spotify is a third-party beneficiary of these terms and can enforce them directly.</li>
      </ul>
      <h2>Leaving</h2>
      <p>You can delete everything Echoes saved about you at any time with <b>Settings → Delete my data</b>.</p>
      <h2>Contact</h2>
      <p>Questions? Message the developer on <a className="up" href="https://www.instagram.com/bibimbapkr/" target="_blank" rel="noreferrer">Instagram</a>.</p>
    </div>
  );
}
