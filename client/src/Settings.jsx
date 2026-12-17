import { useEffect, useState } from 'react';
import { prefs, setPref } from './prefs.js';
import { RANGES, useSound } from './ui.jsx';

const START_PAGES = [['home', 'Home'], ['top', 'Top'], ['stats', 'Stats'], ['wrapped', 'Mixtape']];
const DEFAULT_RANGES = [['', 'Each page decides'], ...RANGES.filter(([id]) => id !== 'custom').map(([id, label]) => [id, label])];

function Switch({ label, hint, on, onChange }) {
  return (
    <label className="setting">
      <span><b>{label}</b><span className="sub">{hint}</span></span>
      <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Choice({ label, hint, value, options, onChange }) {
  return (
    <label className="setting">
      <span><b>{label}</b><span className="sub">{hint}</span></span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

// Tap once to arm, tap again within 4s to erase everything Echoes saved about you.
function DeleteData({ onDeleted }) {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  async function tap() {
    if (!armed) return setArmed(true);
    setError(null);
    const res = await fetch('/api/auth/delete', { method: 'POST' }).catch(() => null);
    if (res?.ok) return onDeleted();
    setArmed(false);
    setError("Couldn't delete your data. Try again.");
  }

  return (
    <div className="danger-zone">
      <p className="sub">
        Erases your plays, Liked Songs and imported history from Echoes right away, then logs you out.
        To also stop Spotify access, remove Echoes at <a className="up" href="https://www.spotify.com/account/apps/" target="_blank" rel="noreferrer">spotify.com/account/apps</a>.
      </p>
      <button className={`button ghost danger${armed ? ' armed' : ''}`} onClick={tap}>
        {armed ? 'Tap again to delete everything' : 'Delete my data'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export default function Settings({ onLogout }) {
  const [p, setP] = useState(prefs);
  const [sound, setSound] = useSound();
  const set = (key) => (value) => { setPref(key, value); setP(prefs()); };

  return (
    <div className="page settings">
      <h1>Settings</h1>

      <section className="panel">
        <h2>Look and feel</h2>
        <Switch label="Click sounds" hint="Soft ticks when you tap" on={sound} onChange={setSound} />
        <Switch label="Album-color glow" hint="Tint pages with cover colors" on={p.glow} onChange={set('glow')} />
        <Switch label="Reduce motion" hint="Fewer slides, fades and shimmer" on={!p.motion} onChange={(v) => set('motion')(!v)} />
      </section>

      <section className="panel">
        <h2>Your stats</h2>
        <Choice label="Start page" hint="What opens first" value={p.start} options={START_PAGES} onChange={set('start')} />
        <Choice label="Default time range" hint="For Top and Stats" value={p.range} options={DEFAULT_RANGES} onChange={set('range')} />
      </section>

      <section className="panel">
        <h2>Account</h2>
        <p className="sub">These settings are saved on this device only.</p>
        <div className="account-actions">
          <a className="button ghost" href="#/import">Import history</a>
          <a className="button ghost" href="#/privacy">Privacy</a>
          <a className="button ghost" href="#/terms">Terms</a>
          <button className="button ghost" onClick={onLogout}>Log out</button>
        </div>
        <DeleteData onDeleted={onLogout} />
      </section>
    </div>
  );
}
