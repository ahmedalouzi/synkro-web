'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import './work-demo.css';

/**
 * The centerpiece: Atomvs's window (projects on the left, the chat in the middle, the result on the right) while it
 * makes three different things from one sentence each. It plays by itself while it is on screen; a tab picks one.
 * With reduced motion it does not play: every tab shows the finished state.
 */
type Kind = 'website' | 'app' | 'program';
const SCENES: { kind: Kind; tab: string; project: string; prompt: string; steps: string[]; done: string }[] = [
  {
    kind: 'website', tab: 'Website', project: 'Shear Joy', prompt: 'Make a website for my barber shop',
    steps: ['Chose the look and wrote the words', 'Built the pages', 'Set up booking with your opening times', 'Checked it on computer and phone'],
    done: 'Your site is ready. Check the prices and opening times I assumed.',
  },
  {
    kind: 'app', tab: 'Phone app', project: 'Sip', prompt: 'An app that reminds me to drink water',
    steps: ['Planned three screens', 'Built the home screen', 'Added reminders and history', 'Ran it on the phone preview'],
    done: 'Sip is running on the preview. Tap + to add a glass.',
  },
  {
    kind: 'program', tab: 'Program', project: 'photo-dates', prompt: 'A script that renames my photos by the day they were taken',
    steps: ['Chose Python', 'Wrote rename.py', 'Tried it on sample files', 'Added a dry run, so nothing is renamed by surprise'],
    done: 'Done. Start it with --go when the list looks right.',
  },
];
const TYPE = 34, STEP = 1150;
const times = (s: (typeof SCENES)[number]) => { const typed = 500 + s.prompt.length * TYPE, steps = s.steps.map((_, i) => typed + 700 + i * STEP), done = steps[steps.length - 1] + 1100; return { typed, steps, done, end: done + 4200 }; };

function Result({ kind, stage }: { kind: Kind; stage: number }) {
  if (kind === 'website') return (
    <div className="wd-browser">
      <div className="wd-browser__bar"><i /><i /><i /><span>localhost:5173</span></div>
      <div className="wd-browser__page" data-stage={stage}>
        <div className="wd-skeleton" aria-hidden="true"><b /><b /><b /><em /></div>
        <Image src="/made/stickers.webp" alt="" width={1200} height={750} sizes="(max-width: 900px) 90vw, 560px" className="wd-shot" />
        <div className="wd-phone-mini"><Image src="/made/booking.webp" alt="" width={585} height={1170} sizes="130px" /></div>
      </div>
    </div>
  );
  if (kind === 'app') return (
    <div className="wd-phone" data-stage={stage}>
      <div className="wd-phone__island" />
      <p className="wd-phone__hi">Good morning</p>
      <div className="wd-glass"><span /><strong>{stage >= 4 ? '5' : stage >= 3 ? '3' : '0'}<small> of 8</small></strong></div>
      <div className="wd-week">{[60, 85, 40, 100, 70, 90, 30].map((h, i) => <i key={i} style={{ height: `${h}%`, transitionDelay: `${i * 60}ms` }} />)}</div>
      <div className="wd-remind"><span>Next reminder</span><strong>11:30</strong></div>
      <div className="wd-add">+</div>
    </div>
  );
  return (
    <pre className="wd-term" data-stage={stage}>
      <span className="wd-term__bar">Terminal</span>
      {['> python rename.py Pictures', '', 'IMG_4411.jpg   →  2026-08-02 14.05.jpg', 'IMG_4412.jpg   →  2026-08-02 14.06.jpg', 'DSC0093.jpg    →  2026-11-20 09.41.jpg', 'IMG_4720.jpg   →  2026-12-24 18.12.jpg', '', '4 photos, nothing renamed yet (dry run).', 'Add --go to rename them.'].map((l, i) => <code key={i} style={{ transitionDelay: `${i * 110}ms` }}>{l || ' '}</code>)}
    </pre>
  );
}

export function WorkDemo() {
  const root = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0), [clock, setClock] = useState(1e9), [still, setStill] = useState(true);
  const s = SCENES[scene], at = times(s);

  useEffect(() => {
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => { setStill(quiet.matches); setClock(quiet.matches ? 1e9 : 0); };
    set();
    quiet.addEventListener('change', set);
    return () => quiet.removeEventListener('change', set);
  }, []);
  useEffect(() => {
    if (still || !root.current) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.25 });
    io.observe(root.current);
    const tick = setInterval(() => { if (seen && !document.hidden) setClock((c) => c + 50); }, 50);
    return () => { io.disconnect(); clearInterval(tick); };
  }, [still]);
  useEffect(() => { if (!still && clock > at.end) { setScene((i) => (i + 1) % SCENES.length); setClock(0); } }, [clock, at.end, still]);

  const typed = Math.max(0, Math.min(s.prompt.length, Math.floor((clock - 500) / TYPE))), sent = clock >= at.typed + 300;
  const stage = at.steps.filter((x) => clock >= x + STEP - 150).length, finished = clock >= at.done;
  return (
    <div ref={root} className="wd motion-keep">
      <div className="wd-tabs" role="group" aria-label="What to watch being made">
        {SCENES.map((x, i) => <button key={x.kind} type="button" aria-pressed={i === scene} className="press" onClick={() => { setScene(i); setClock(still ? 1e9 : 0); }}>{x.tab}<i aria-hidden="true" style={{ transform: `scaleX(${i !== scene ? 0 : still ? 1 : Math.min(1, clock / at.end)})` }} /></button>)}
      </div>
      <div className="wd-window" role="img" aria-label={`Atomvs making a ${s.tab.toLowerCase()} from the sentence “${s.prompt}”`}>
        <aside className="wd-side">
          <p>Projects</p>
          {SCENES.map((x, i) => <span key={x.kind} className={i === scene ? 'is-on' : ''}><i data-kind={x.kind} />{x.project}</span>)}
          <span className="wd-new">+ New chat</span>
        </aside>
        <section className="wd-chat">
          <div className="wd-talk">
            {sent && <p className="wd-ask">{s.prompt}</p>}
            {sent && <ul>{s.steps.map((x, i) => clock >= at.steps[i] && <li key={x} className={clock >= at.steps[i] + STEP - 150 ? 'is-done' : ''}><i />{x}</li>)}</ul>}
            {finished && <p className="wd-done">{s.done}</p>}
          </div>
          <div className="wd-box"><span>{sent ? <em>Ask for a change…</em> : <>{s.prompt.slice(0, typed)}<b /></>}</span><i className={typed > 3 && !sent ? 'is-ready' : ''}>↑</i></div>
        </section>
        <section className="wd-result" key={s.kind}><Result kind={s.kind} stage={stage} /></section>
      </div>
    </div>
  );
}
