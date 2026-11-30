import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { get, fmt, plural } from './api.js';
import { Art, Liked, useSound } from './ui.jsx';
import { play } from './sound.js';

const todayStr = () => new Date().toLocaleDateString('en-CA');
const CHOICES = [
  ['year', 'This year', () => `range=custom&from=${new Date().getFullYear()}-01-01&to=${todayStr()}`],
  ['6m', 'Last 6 months', () => 'range=6m'],
  ['life', 'All time', () => 'range=life'],
  ['custom', 'Pick dates', null],
];
const monthName = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString(undefined, { month: 'short' });
const dayName = (d) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

// "That's 28 days straight" style fact for the minutes card.
function minutesFact(min) {
  if (min >= 2880) return `That's ${Math.round(min / 1440)} days of music, back to back.`;
  if (min >= 120) return `That's ${Math.round(min / 60)} hours of music, back to back.`;
  return 'Every minute counts.';
}

// Mixtape look: every time the story opens, each card gets a random accent and pattern.
// Teasers get bold bands; reveal and list cards get quiet, minimal ones so the data stays easy to read.
const ACCENTS = ['#8f87f1', '#ff5a36', '#e8b524', '#1ed760'];
const PATTERNS = {
  teaser: ['rings', 'stripes', 'checker', 'dots', 'arc'],
  big: ['grid', 'dotgrid', 'lines', 'hatch', 'circle', 'corner'],
  list: ['grid', 'dotgrid', 'lines', null],
};
const BANDS = PATTERNS.teaser;
const DOODLES = [
  'M-10 70 C 40 10, 90 120, 150 50 S 240 20, 290 80',
  'M-5 30 C 60 110, 120 0, 180 70 S 250 110, 290 20',
  'M20 100 C 60 20, 140 120, 200 40 C 230 0, 270 60, 250 90',
];
const pick = (list, not) => {
  const opts = list.filter((x) => x !== not);
  return opts[Math.floor(Math.random() * opts.length)];
};

// Neighbouring cards never repeat a color or a pattern. Cards with cover art sometimes use it, blurred, as the background.
function randomLooks(cards) {
  let prev = {};
  return cards.map(({ kind, cover }) => (prev = {
    cover: cover && Math.random() < 0.6 ? cover : null,
    paper: Math.random() < 0.4,
    acc: pick(ACCENTS, prev.acc),
    pat: pick(PATTERNS[kind], prev.pat),
    top: Math.random() < 0.5,
    flip: Math.random() < 0.5,
    doodle: kind !== 'list' && Math.random() < 0.6 ? Math.floor(Math.random() * DOODLES.length) : -1,
  }));
}

function Pattern({ pat, top, flip }) {
  if (!pat) return null;
  // Every pattern is drawn from the bottom-left; mirroring moves it to any corner.
  const style = { scale: `${flip ? -1 : 1} ${top ? -1 : 1}` };
  const swept = pat === 'rings' || pat === 'corner';
  return (
    <>
      <div className={`pat ${pat} ${top ? 'top' : ''}`} style={style} />
      {swept && <div className={`pat ${pat} sweep ${top ? 'top' : ''}`} style={style} />}
    </>
  );
}

// Counts up to n when the card appears (straight to n when the device asks for less motion).
function Count({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(n);
    const t0 = performance.now();
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1100);
      setV(Math.round(n * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return fmt(v);
}

function Card({ c, look }) {
  const band = !look.cover && BANDS.includes(look.pat);
  const pad = band ? (look.top ? 'pad-top' : 'pad-bottom') : '';
  const skin = look.cover ? 'on-cover' : look.paper ? 'on-light' : '';
  return (
    <div className={`story-card k-${c.kind} ${skin} ${pad}`} style={{ '--a': look.acc }} aria-label={c.label}>
      {look.cover ? <><img className="cover-bg" src={look.cover} alt="" /><div className="cover-shade" /></> : <Pattern {...look} />}
      {look.doodle >= 0 && (
        <svg className={`doodle ${band && look.top ? 'bottom' : 'top'}`} viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">
          <path d={DOODLES[look.doodle]} pathLength="1" />
        </svg>
      )}
      {c.extra}
      <div className="sc-body">{c.body}</div>
      <span className="mark">Echoes</span>
    </div>
  );
}

// Builds the cards from the data, skipping ones with nothing to show. Most stories come in two beats:
// a short teaser line first, then the reveal. Each card names the song that plays behind it.
function buildCards(w, title, stamp) {
  const cards = [];
  const a = w.topArtists[0];
  const tracks = w.topTracks;
  const song = (x) => (x?.name && x?.artist ? { name: x.name, artist: x.artist } : null);
  // The music counts up from your #5; your #1 is saved for the "Your top songs" reveal.
  const top = (n) => song(tracks[Math.min(n, tracks.length - 1)]);
  const isNo1 = (x) => x && tracks[0] && x.name === tracks[0].name && x.artist === tracks[0].artist;
  const notNo1 = (x) => (isNo1(x) ? null : x);
  const artistSong = song(tracks.find((t, n) => n > 0 && t.artist === a?.name)) ?? top(2);

  cards.push(
    {
      key: 'hi', label: 'Intro', kind: 'teaser', song: top(4),
      body: <><p className="tease">Your story,<br />rewound.</p><p className="k">{title}. Tap to start.</p></>,
      extra: <p className={`stamp ${stamp.length > 4 ? 'long' : ''}`} aria-hidden="true">{stamp}</p>,
    },
    { key: 'min-t', label: 'Minutes', kind: 'teaser', song: top(4), body: <p className="tease">You pressed play.<br />We kept count.</p> },
    {
      key: 'min', label: 'Minutes listened', kind: 'big', song: top(4),
      body: (
        <>
          <p className="k">{title}, you listened for</p>
          <p className="big huge"><Count n={w.minutes} /></p>
          <p className="unit">minutes</p>
          <p className="k fact">{minutesFact(w.minutes)}</p>
        </>
      ),
    },
  );
  if (w.topGenres.length) {
    cards.push(
      { key: 'genre-t', label: 'Genres', kind: 'teaser', song: top(3), body: <><p className="tease">Taste like yours<br />won't sit still.</p><p className="k">Let's name it anyway.</p></> },
      {
        key: 'genre', label: 'Top genres', kind: 'list', song: top(3),
        body: (
          <>
            <p className="big title">Your top genres</p>
            <ol className="tape">{w.topGenres.map((g, n) => <li key={g.name}><b>{n + 1}</b><span>{g.name}</span></li>)}</ol>
          </>
        ),
      },
    );
  }
  if (a) {
    cards.push(
      {
        key: 'artist-t', label: 'Top artist', kind: 'teaser', song: artistSong,
        body: (
          <>
            <p className="tease">Who ran the show?</p>
            <div className="target">{w.topArtists.slice(0, 3).map((x) => <Art key={x.id} src={x.image} round />)}</div>
          </>
        ),
      },
      {
        key: 'artist', label: 'Top artist', kind: 'big', song: artistSong, cover: a.image,
        body: (
          <>
            <Art src={a.image} round className="story-art hero" />
            <p className="big name">{a.name}</p>
            <p className="k">{plural(a.streams, 'stream')} · {a.minutes >= 60 ? plural(Math.round(a.minutes / 60), 'hour') : plural(a.minutes, 'minute')}</p>
          </>
        ),
      },
    );
  }
  if (w.obsession) {
    const o = w.obsession;
    cards.push(
      { key: 'obsession-t', label: 'Obsession', kind: 'teaser', song: notNo1(song(o)) ?? top(2), body: <p className="tease">One song wouldn't<br />let you go.</p> },
      {
        key: 'obsession', label: 'Obsession', kind: 'big', song: notNo1(song(o)) ?? top(2), cover: o.image,
        body: (
          <>
            <Art src={o.image} className="story-art square pop" />
            <p className="big name">{o.name}</p>
            <p className="k">The week of {dayName(o.weekOf)}, you played it <b className="accent">{plural(o.streams, 'time')}</b>.</p>
          </>
        ),
      },
    );
  }
  if (w.likedCount) {
    const f = w.firstLiked;
    cards.push({
      key: 'liked', label: 'Liked songs', kind: 'big', song: notNo1(song(f)) ?? top(2),
      body: (
        <>
          <p className="k">{title}, you liked</p>
          <p className="big huge"><Count n={w.likedCount} /></p>
          <p className="unit">new {w.likedCount === 1 ? 'song' : 'songs'}</p>
          {f?.name && (
            <>
              <p className="k fact">The first one was</p>
              <ol className="story-list">
                <li><span className="n"><Liked /></span><Art src={f.image} /><span><b>{f.name}</b><span className="dim">{f.artist}</span></span></li>
              </ol>
            </>
          )}
        </>
      ),
    });
  }
  if (w.eras.length >= 2) {
    cards.push({
      key: 'eras', label: 'Monthly eras', kind: 'list', song: top(2),
      body: (
        <>
          <p className="big title">Your eras</p>
          <div className="eras">
            {w.eras.slice(-12).map((e) => (
              <p key={e.month}><span className="dim">{monthName(e.month)}</span><b className={e.artist === a?.name ? 'accent' : ''}>{e.artist}</b></p>
            ))}
          </div>
        </>
      ),
    });
  }
  if (w.personality) {
    cards.push({
      key: 'me', label: 'Listening personality', kind: 'big', song: top(1),
      body: (
        <>
          <div className="pin" aria-hidden="true">★</div>
          <p className="k">Your listening personality</p>
          <p className="big name">{w.personality.title}</p>
          <div className="traits">
            {w.personality.traits.map((t) => (
              <p key={t.name}><b className="accent">{t.value}</b><span className="dim">{t.detail}</span></p>
            ))}
          </div>
        </>
      ),
    });
  }
  // Last stop before the summary, so your #1 song finally plays.
  if (tracks.length) {
    cards.push(
      { key: 'songs-t', label: 'Top songs', kind: 'teaser', song: top(1), body: <p className="tease">One song stood<br />above the rest.</p> },
      {
        key: 'songs', label: 'Top songs', kind: 'list', song: top(0), cover: tracks[0].image,
        body: (
          <>
            <p className="big title">Your top songs</p>
            <ol className="story-list">
              {tracks.map((t, i) => (
                <li key={t.id}>
                  <b className="n">{i + 1}</b>
                  <Art src={t.image} />
                  <span><b>{t.name}</b><span className="dim">{t.artist}</span></span>
                </li>
              ))}
            </ol>
          </>
        ),
      },
    );
  }
  cards.push({
    key: 'summary', label: 'Summary', kind: 'list', song: top(0),
    body: (
      <>
        {a && (
          <div className="sum-art">
            <Art src={a.image} className="story-art square" />
            <span className="sum-stamp" aria-hidden="true">{stamp}</span>
          </div>
        )}
        <div className="summary">
          <div><span className="dim">Top artists</span>{w.topArtists.slice(0, 3).map((x) => <b key={x.id}>{x.name}</b>)}</div>
          <div><span className="dim">Top songs</span>{tracks.slice(0, 3).map((x) => <b key={x.id}>{x.name}</b>)}</div>
          <div><span className="dim">Minutes</span><b className="stat">{fmt(w.minutes)}</b></div>
          {w.topGenres.length ? (
            <div><span className="dim">Top genre</span><b className="stat">{w.topGenres[0].name}</b></div>
          ) : (
            <div><span className="dim">Different songs</span><b className="stat">{fmt(w.uniqueTracks)}</b></div>
          )}
        </div>
      </>
    ),
  });
  return cards;
}

// One lookup per song for the whole tab.
const clips = new Map();
function clipFor(s) {
  const key = `${s.name}\n${s.artist}`;
  if (!clips.has(key)) {
    clips.set(key, get(`/api/stats/preview?${new URLSearchParams({ name: s.name, artist: s.artist })}`).then((r) => r.url).catch(() => null));
  }
  return clips.get(key);
}

// Smooth volume change so songs cross-fade instead of cutting.
function fadeTo(audio, to, done) {
  cancelAnimationFrame(audio.fade);
  const from = audio.volume, t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / 400);
    audio.volume = from + (to - from) * p;
    if (p < 1) audio.fade = requestAnimationFrame(step);
    else done?.();
  };
  audio.fade = requestAnimationFrame(step);
}

// Plays the current card's song in the background; the same song keeps playing across a teaser and its reveal.
function useCardMusic(s, on, step) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(null);
  const key = s ? `${s.name}\n${s.artist}` : '';

  useEffect(() => {
    const a = new Audio();
    a.loop = true;
    a.volume = 0;
    audio.current = a;
    return () => { cancelAnimationFrame(a.fade); a.pause(); a.removeAttribute('src'); };
  }, []);

  useEffect(() => {
    const a = audio.current;
    let live = true;
    const stop = () => { setPlaying(null); fadeTo(a, 0, () => a.pause()); };
    if (!on || !s) { stop(); return; }
    clipFor(s).then((url) => {
      if (!live) return;
      if (!url) return stop();
      setPlaying(s);
      const start = () => a.play().then(() => fadeTo(a, 0.8)).catch(() => setPlaying(null)); // blocked autoplay: stay quiet
      if (a.dataset.url === url) return start();
      fadeTo(a, 0, () => {
        if (!live) return;
        a.src = a.dataset.url = url;
        start();
      });
    });
    return () => { live = false; };
  }, [key, on, step]); // eslint-disable-line react-hooks/exhaustive-deps -- step: retry on every tap if the browser blocked autoplay

  // iPhones only let sound start inside a tap, so taps call this directly too.
  const unlock = () => {
    const a = audio.current;
    if (a?.src && a.paused) a.play().then(() => fadeTo(a, 0.8)).catch(() => {});
  };
  return [playing, unlock];
}

function Story({ data, title, stamp, onExit }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);
  const [soundOn, setSoundOn] = useSound();
  const cardRef = useRef(null);
  const down = useRef(null);
  const cards = buildCards(data, title, stamp);
  const [looks] = useState(() => randomLooks(cards));
  const [playing, unlock] = useCardMusic(cards[i].song, soundOn, i);
  const go = (d) => { setDir(d); setI((n) => Math.min(cards.length - 1, Math.max(0, n + d))); };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onExit();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  // Tap left third = back, rest = next; or swipe sideways.
  function onPointerUp(e) {
    if (!down.current) return;
    const dx = e.clientX - down.current.x;
    down.current = null;
    if (Math.abs(dx) > 40) return go(dx < 0 ? 1 : -1);
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? -1 : 1);
  }

  async function save() {
    setSaving(true);
    cardRef.current.classList.add('saving'); // freeze every animation on its last frame for the picture
    try {
      // 360px card × 3 = a 1080 × 1920 story image
      const url = await toPng(cardRef.current.querySelector('.story-card'), { pixelRatio: 3, cacheBust: true });
      const link = Object.assign(document.createElement('a'), { href: url, download: `echoes-wrapped-${i + 1}.png` });
      link.click();
      play('ok');
    } finally {
      cardRef.current?.classList.remove('saving');
      setSaving(false);
    }
  }

  return (
    <div className="story">
      <div className="story-bars" aria-hidden="true">
        {cards.map((c, n) => <i key={c.key} className={n <= i ? 'on' : ''} />)}
      </div>
      <div
        className="story-stage"
        ref={cardRef}
        onPointerDown={(e) => { down.current = { x: e.clientX }; if (soundOn) unlock(); }}
        onPointerUp={onPointerUp}
        aria-live="polite"
      >
        <div className={`story-slide ${dir > 0 ? 'from-right' : 'from-left'}`} key={i}><Card c={cards[i]} look={looks[i]} /></div>
      </div>
      <p className="sub story-song" aria-live="polite">{playing ? `♪ ${playing.name} · ${playing.artist}` : ' '}</p>
      <div className="story-actions">
        <button className="pill" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous card">Back</button>
        <span className="sub">{i + 1} / {cards.length}</span>
        <button className="pill" onClick={() => go(1)} disabled={i === cards.length - 1} aria-label="Next card">Next</button>
        <button className="icon-btn" aria-pressed={soundOn} onClick={() => { if (!soundOn) unlock(); setSoundOn(!soundOn); }} title={soundOn ? 'Mute music' : 'Play music'}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5 6 9H2v6h4l5 4z" />
            {soundOn ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m22 9-6 6m0-6 6 6" />}
          </svg>
          <span className="sr-only">Music</span>
        </button>
      </div>
      <div className="story-actions">
        <button className="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save image'}</button>
        <button className="button ghost" onClick={onExit}>Done</button>
      </div>
    </div>
  );
}

export default function Wrapped() {
  const [choice, setChoice] = useState('year');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [state, setState] = useState({ data: null, error: null, loading: false });

  const pick = CHOICES.find((c) => c[0] === choice);
  const query = choice === 'custom' ? (from && to && from <= to ? `range=custom&from=${from}&to=${to}` : null) : pick[2]();
  const year = String(new Date().getFullYear());
  const title = choice === 'year' ? `In ${year}` : choice === '6m' ? 'In the last 6 months' : choice === 'life' ? 'Since you started' : 'In this stretch';
  const stamp = choice === 'year' ? year : choice === 'custom' && from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : 'Echoes';

  async function play() {
    setState({ data: null, error: null, loading: true });
    try {
      const data = await get(`/api/stats/wrapped?${query}`);
      setState({ data: data.streams ? data : null, error: data.streams ? null : new Error('empty'), loading: false });
    } catch (error) {
      setState({ data: null, error, loading: false });
    }
  }

  if (state.data) return <div className="page"><Story data={state.data} title={title} stamp={stamp} onExit={() => setState({ data: null, error: null, loading: false })} /></div>;

  return (
    <div className="page">
      <section className="wrapped-start">
        <p className="logo">Echoes Wrapped</p>
        <p className="hero-name">Your story, any time.</p>
        <div className="pills" role="group" aria-label="Wrapped range">
          {CHOICES.map(([id, label]) => (
            <button key={id} className="pill" aria-pressed={choice === id} onClick={() => setChoice(id)}>{label}</button>
          ))}
        </div>
        {choice === 'custom' && (
          <div className="dates">
            <label className="sub">From <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="sub">To <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}
        <button className="button" onClick={play} disabled={!query || state.loading}>{state.loading ? 'Wrapping…' : 'Play my Wrapped'}</button>
        {state.error?.message === 'empty' && <p className="sub">No streams in this range yet. Try All time, or import your history on the Your data page.</p>}
        {state.error && state.error.message !== 'empty' && <p className="error">Couldn't build your Wrapped: {state.error.message}</p>}
      </section>
    </div>
  );
}
