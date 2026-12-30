import Image from 'next/image';

/** Websites built by Atomvs's website engine, each in another look: a wall one pulls sideways. */
const SITES = [
  { src: 'stickers', name: 'Barber shop', look: 'Stickers you can throw around' },
  { src: 'newspaper', name: 'Coffee house', look: 'The front page of a newspaper' },
  { src: 'blueprint', name: 'Car workshop', look: 'A construction drawing' },
  { src: 'film', name: 'Perfume', look: 'A film with one light' },
  { src: 'paper', name: 'Bakery', look: 'Cut paper and tape' },
  { src: 'poster', name: 'Boxing club', look: 'A poster in flat colour' },
  { src: 'desk', name: 'Motion designer', look: 'A desk full of windows' },
  { src: 'grid', name: 'Architects', look: 'A strict, visible grid' },
];

export function Made() {
  return (
    <div className="made" tabIndex={0} role="group" aria-label="Example websites, scroll sideways to see all">
      {SITES.map((s) => (
        <figure key={s.src} className="made-item">
          <Image src={`/made/${s.src}.webp`} alt={`The start page of an example website for a ${s.name.toLowerCase()}: ${s.look.toLowerCase()}`} width={1200} height={750} sizes="(max-width: 760px) 84vw, 620px" />
          <figcaption><strong>{s.name}</strong><span>{s.look}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}

/** A booking on a visitor's phone and the same bookings on the owner's private page. */
export function BookingShow() {
  return (
    <div className="booking-show">
      <div className="booking-owner" data-reveal><Image src="/made/owner.webp" alt="The owner's page: three bookings for tomorrow with buttons to call, confirm and cancel" width={1200} height={900} sizes="(max-width: 900px) 92vw, 720px" /></div>
      <div className="booking-phone" data-reveal style={{ transitionDelay: '140ms' }}><Image src="/made/booking.webp" alt="A visitor choosing a day and a free time on a phone" width={585} height={1170} sizes="(max-width: 900px) 40vw, 250px" /></div>
    </div>
  );
}

/** The first message decides what is made. */
const ASKS = [
  ['A site for my bakery', 'Website'],
  ['تطبيق يذكرني أشرب مي', 'Phone app'],
  ['Fotoğraflarımı tarihe göre adlandıran program', 'Python program'],
  ['Turn this Go server into a Docker image', 'Your own project'],
];
export function Asks() {
  return (
    <ul className="asks">
      {ASKS.map(([say, gets], i) => <li key={say} data-reveal style={{ transitionDelay: `${i * 90}ms` }}><p dir="auto">{say}</p><span><i aria-hidden="true" />{gets}</span></li>)}
    </ul>
  );
}
