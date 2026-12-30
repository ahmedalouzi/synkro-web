import Link from 'next/link';
import { latestDownloads } from '@/lib/latest-release';

// The Download links follow the latest release: re-checked at most every 10 minutes.
export const revalidate = 600;
import { WorkDemo } from '@/components/home/WorkDemo';
import { Asks, BookingShow, Made } from '@/components/home/Made';
import { Bento } from '@/components/home/Bento';
import { SpaceScene } from '@/components/home/SpaceScene';
import { PosterAtom } from '@/components/home/PosterAtom';
import { RingedEarth } from '@/components/home/RingedEarth';
import { HomeMotion } from '@/components/home/HomeMotion';
import { Marquee } from '@/components/home/Marquee';
import { PlatformPicker } from '@/components/home/PlatformPicker';
import { site } from '@/lib/config';
import './home.css';

const marquee = ['Websites', 'Flutter', 'React Native', 'Expo', 'TypeScript', 'Python', 'Go', 'Rust', 'C#', 'Java', 'PHP', 'Swift', 'Bookings', 'Shops', 'Git', 'Terminal'];

/** Where each step's node sits on the orbit curve (x, y as % of the 1200×260 drawing). */
const nodes = [['16.67%', '51.2%'], ['50%', '27.9%'], ['83.33%', '51.2%']];

const steps = [
  { n: '01', title: 'Describe it', text: 'Write what you want in your own language: a website, an app, a program, or one small fix. A screenshot helps.' },
  { n: '02', title: 'Watch it build', text: 'It plans, builds and checks its own work while you look at the running result. Keep or undo every change.' },
  { n: '03', title: 'Ship it', text: 'Build the finished website for any web host, build your Android app in our cloud, or run the program right there.' },
];

export default async function Home() {
  const downloads = await latestDownloads();
  const windows = downloads.windows;
  return (
    <>
      <HomeMotion />

      {/* ── Hero: a 3D space scene, the headline bottom-left, the pitch bottom-right ── */}
      <section className="space-hero" aria-labelledby="hero-title">
        <div className="space-sky" aria-hidden="true" />
        {/* A still of the 3D scene with a light SVG atom on it: shown on weak devices, without WebGL,
            or while the scene is slow to start. */}
        <div className="space-poster" aria-hidden="true">
          <div className="space-poster-frame"><PosterAtom /></div>
        </div>
        <SpaceScene />
        <div className="space-fade" aria-hidden="true" />

        <div className="hero-content motion-keep">
          <div className="hero-left">
            <p className="hero-kicker">
              <span className="hero-pill-dot" />
              <span>Apps</span>
              <span className="hero-kicker-pill">Websites</span>
              <span>Programs</span>
            </p>
            <h1 id="hero-title" className="hero-display">
              <span className="line"><span>Apps, websites,</span></span>
              <span className="line"><span>and programs,</span></span>
              <span className="line"><span>made by <em>asking.</em></span></span>
            </h1>
          </div>

          <div className="hero-right">
            <div className="hero-card glass">
              <p className="hero-card-tag">
                <span className="hero-pill-dot" />
                Live preview
              </p>
              <p className="hero-card-lead">
                Say what you need. <em>Watch it</em> come alive.
              </p>
              <p className="hero-card-text">
                Atomvs plans it, builds it and checks it, while you see it running on a computer or phone screen beside the chat.
              </p>
              <PlatformPicker windowsUrl={windows.url} appImageUrl={downloads.appImage?.url} debUrl={downloads.deb?.url} version={downloads.version} />
            </div>
            <a href="#demo" className="scroll-cue">
              <span className="scroll-cue-ring" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 4.5 6 7.5l3-3" /></svg>
              </span>
              Scroll to begin
            </a>
          </div>
        </div>
      </section>

      {/* ── 01 · One window, three kinds of things ───────────── */}
      <section id="demo" className="section demo-section scroll-mt-16">
        <div className="horizon" aria-hidden="true"><span /></div>
        <div className="wrap">
          <div className="section-head" data-split>
            <div>
              <p className="kicker"><span className="idx">01</span><span className="dot" />One sentence</p>
              <h2 className="display section-title">Ask for it. <em>Watch it appear.</em></h2>
            </div>
            <p className="lead">Your projects on the left, the chat in the middle, the running result beside it. Every change to your files can be kept or undone.</p>
          </div>
          <div className="hero-stage mx-auto max-w-[1180px]">
            <WorkDemo />
          </div>
        </div>
      </section>

      {/* ── 02 · Websites ────────────────────────────────────── */}
      <section className="section">
        <div className="wrap">
          <div className="section-head" data-split>
            <div>
              <p className="kicker"><span className="idx">02</span><span className="dot" />Websites</p>
              <h2 className="display section-title">No two sites <em>look the same.</em></h2>
            </div>
            <p className="lead">A bakery should not look like a law firm. Atomvs picks a look that belongs to the business, and never the one it used for you last time.</p>
          </div>
        </div>
        <Made />
        <p className="wrap made-note">Example businesses, invented for this page. The sites were built by the Atomvs website engine.</p>
      </section>

      <section className="section">
        <div className="wrap grid items-center gap-14 lg:grid-cols-[1fr_1.5fr]">
          <div className="flex flex-col gap-6" data-split>
            <p className="kicker"><span className="dot" />Bookings</p>
            <h2 className="display display-md section-title">Customers book. <em>You see it.</em></h2>
            <p className="lead">Visitors only see times that are really free and long enough for the service. You confirm, call or cancel on a private page that only you can open.</p>
            <ul className="spec-list" data-split-rest>
              <li><span>For</span>Barbers, clinics, garages, teachers, tables</li>
              <li><span>Also keeps</span>Messages and shop orders</li>
              <li><span>Stored in</span>Your own Supabase database</li>
            </ul>
          </div>
          <BookingShow />
        </div>
      </section>

      {/* ── Ticker ───────────────────────────────────────────── */}
      <Marquee items={marquee} />

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap">
          <div className="section-head" data-split>
            <div>
              <p className="kicker"><span className="idx">03</span><span className="dot" />One window</p>
              <h2 className="display section-title">Code, preview and AI, <em>side by side.</em></h2>
            </div>
            <p className="lead">Never look at the code if you do not want to. When you do, it is a full editor, not a locked box: the files are yours, on your computer.</p>
          </div>
          <Bento />
        </div>
      </section>

      {/* ── 03 · How it works: a comet travels an orbit through the three steps ── */}
      <section className="section orbit-section">
        <div className="wrap">
          <div className="section-head" data-split>
            <div>
              <p className="kicker"><span className="idx">04</span><span className="dot" />How it works</p>
              <h2 className="display section-title">From a sentence to <em>something that runs.</em></h2>
            </div>
            <p className="lead">Three steps in one window.</p>
          </div>

          <div className="orbit">
            <div className="orbit-canvas" aria-hidden="true">
              <svg viewBox="0 0 1200 260" className="orbit-svg">
                <defs>
                  <linearGradient id="orbit-grad" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#7c83ff" />
                    <stop offset=".5" stopColor="#47c5fb" />
                    <stop offset="1" stopColor="#f0abfc" />
                  </linearGradient>
                  <radialGradient id="comet-grad">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset=".35" stopColor="#c7c9ff" stopOpacity=".85" />
                    <stop offset="1" stopColor="#7c83ff" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path className="orbit-track" d="M 0 230 C 300 20, 900 20, 1200 230" />
                <path id="orbit-path" className="orbit-line" d="M 0 230 C 300 20, 900 20, 1200 230" />
                <circle className="orbit-comet" r="22" cx="0" cy="230" fill="url(#comet-grad)" />
              </svg>
              {nodes.map((n, i) => (
                <span key={i} className="orbit-node" data-node={i} style={{ left: n[0], top: n[1] }} />
              ))}
            </div>
            <div className="orbit-steps">
              {steps.map((s, i) => (
                <div key={s.n} className="step" data-step={i} data-reveal style={{ transitionDelay: `${i * 120}ms` }}>
                  <span className="step-n">{s.n}</span>
                  <h3 className="step-title">{s.title}</h3>
                  <p className="step-text">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 05 · The first message ───────────────────────────── */}
      <section className="section">
        <div className="wrap grid items-center gap-14 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-6" data-split>
            <p className="kicker"><span className="idx">05</span><span className="dot" />Nothing to set up</p>
            <h2 className="display display-md section-title">No questions first. <em>Just say it.</em></h2>
            <p className="lead">You do not choose a framework. Your first message decides what is made, and Atomvs answers in the language you write in.</p>
            <ul className="spec-list" data-split-rest>
              <li><span>Phone apps</span>Flutter · React Native with Expo</li>
              <li><span>Websites</span>React · TypeScript · Tailwind CSS</li>
              <li><span>Programs</span>Python, Go, Rust, C#, Java and more</li>
            </ul>
          </div>
          <Asks />
        </div>
      </section>

      {/* ── CTA: Earth wearing Saturn's ring rises below the copy ── */}
      <section className="eclipse-section">
        <div className="planet-stage" aria-hidden="true">
          {/* A still of the 3D Earth: shown on weak devices, with reduced motion, or without WebGL. */}
          <div className="earth-poster" />
          <RingedEarth />
        </div>
        <div className="wrap eclipse-content" data-split>
          <p className="kicker"><span className="dot" />Free to start</p>
          <h2 className="display section-title">It starts with <em>one sentence.</em></h2>
          <p className="lead">Free to start. Upgrade when you build every day.</p>
          <div className="flex flex-wrap justify-center gap-3" data-split-rest>
            <a href={windows.url} className="btn-shine press"><span>Download for Windows</span></a>
            <Link href="/docs" className="btn-ghost press">Read the docs</Link>
          </div>
        </div>
      </section>
    </>
  );
}
