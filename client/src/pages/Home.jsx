import Curtain from '../components/Curtain';
import { useRef, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Brand, Player } from '../components/Record';
import '../styles/poster.css';

const tabs = [
  [
    'Find a band',
    'Profile',
    'musician',
    'Tell us what you play and when you’re free. We’ll show you bands looking for your sound.',
  ],
  [
    'Recruit',
    'Matches',
    'musician',
    'Give the missing part a name. List the instruments your band needs and compare schedules.',
  ],
  [
    'Book a room',
    'Rooms',
    'musician',
    'Pick a day and a room. Check the hourly rate and deposit before you reserve.',
  ],
  [
    'Find a gig',
    'Events',
    'musician',
    'Read the open calls. Send a pitch without your name and let the music go first.',
  ],
  [
    'List a studio',
    'Rooms',
    'venue_owner',
    'Bring your business details. Once approved, you can set rates and block out phone bookings.',
  ],
  [
    'Post a gig',
    'Events',
    'organiser',
    'After approval, put out a call and review anonymous pitches from the scene.',
  ],
];
function TearOffs({ user }) {
  const [index, pick] = useState(null),
    dialog = useRef(null),
    start = useRef(null);
  const [label, , role, description] = tabs[index ?? 0];
  const active = user?.roles?.some((r) => r.role === role && r.status === 'active');
  const verify =
    role === 'venue_owner' && user?.roles?.some((r) => r.role === role && r.status === 'pending');
  const needsRole = user && !active && !verify;
  const destination = !user
    ? '/register?role=' + role
    : verify
      ? '/dashboard'
      : needsRole
        ? '/dashboard'
        : '/dashboard';
  const action = !user
    ? 'Join TaalMel'
    : verify
      ? 'Check account'
      : needsRole
        ? 'Check account'
        : 'My account';
  // Animate from the actual tab, including when the user activates it by keyboard.
  function tear(i, tab) {
    if (dialog.current.open) return;
    const rect = tab.getBoundingClientRect();
    dialog.current.style.setProperty(
      '--from-x',
      rect.left + rect.width / 2 - window.innerWidth / 2 + 'px',
    );
    dialog.current.style.setProperty(
      '--from-y',
      rect.top + rect.height / 2 - window.innerHeight / 2 + 'px',
    );
    pick(i);
    dialog.current.showModal();
  }
  return (
    <>
      <div className="tear" id="tabs">
        <div className="tearTitle">
          Take one <span aria-hidden="true">↓</span>
        </div>
        {tabs.map(([name], i) => (
          <button
            key={name}
            data-torn={index === i}
            aria-haspopup="dialog"
            onPointerDown={(e) => {
              start.current = e.clientY;
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (start.current !== null)
                e.currentTarget.style.setProperty(
                  '--pull',
                  Math.min(75, Math.max(0, e.clientY - start.current)) + 'px',
                );
            }}
            onPointerCancel={(e) => {
              start.current = null;
              e.currentTarget.style.removeProperty('--pull');
            }}
            onPointerUp={(e) => {
              if (start.current !== null && e.clientY - start.current > 34)
                tear(i, e.currentTarget);
              start.current = null;
              e.currentTarget.style.removeProperty('--pull');
            }}
            onClick={(e) => tear(i, e.currentTarget)}
          >
            <small>TM / 0{i + 1}</small>
            {name}
            <span aria-hidden="true">↘</span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="passTitle" className="pass" onClose={() => pick(null)}>
        <button className="shut" aria-label="Close pass" onClick={() => dialog.current.close()}>
          ×
        </button>
        <small>BACKSTAGE PASS / 0{index + 1}</small>
        <h2 id="passTitle">{label}</h2>
        <p>{description}</p>
        {needsRole && (
          <p>
            This takes an active {role.replace('_', ' ')} role. Roles are chosen when you register.
            Your account shows which ones are active.
          </p>
        )}
        <a className="printButton" href={destination}>
          {action} ↗
        </a>
      </dialog>
    </>
  );
}

export default function Home() {
  const { user } = useAuth(),
    [open, menu] = useState(false);
  const menuButton = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!menuButton.current.closest('header').contains(event.target)) menu(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        menu(false);
        menuButton.current.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  useEffect(() => {
    // React mounts the poster after the browser's initial fragment lookup.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView?.();
  }, []);
  const join = user ? '/dashboard' : '/register';
  const musician = user?.roles?.some((r) => r.role === 'musician' && r.status === 'active');
  return (
    <div className="bill" id="top">
      <Curtain />
      <a className="skip" href="#poster">
        Skip to poster
      </a>
      <header className="frame billBar">
        <Brand />
        <nav
          className={open ? 'expanded' : ''}
          onClick={() => menu(false)}
          id="poster-menu"
          aria-label="Main navigation"
        >
          <a href="#bands">Bandmates</a>
          <a href="#rooms">Studios</a>
          <a href="#gigs">Gigs</a>
          <a href="#tabs">Take one</a>
        </nav>
        <div>
          {!user && <a href="/login">Log in</a>}
          <a className="printButton" href={join}>
            {user ? 'My account' : 'Join free'} <span>↗</span>
          </a>
          <button
            ref={menuButton}
            className="hamb"
            aria-expanded={open}
            aria-controls="poster-menu"
            aria-label="Menu"
            onClick={(e) => {
              if (!open) {
                const first = e.currentTarget.closest('header').querySelector('nav a');
                window.requestAnimationFrame?.(() => first.focus({ preventScroll: true }));
              }
              menu(!open);
            }}
          >
            {open ? '×' : '☰'}
          </button>
        </div>
      </header>
      <main id="poster">
        <div className="opening">
          <div className="frame spread">
            <div className="headline">
              <h1 aria-label="Find your band.">
                <span>Find your</span>
                <strong>
                  Band<b>.</b>
                </strong>
              </h1>
              <p>Meet bandmates, book rehearsal rooms and find gigs across Nepal.</p>
              <div className="choices">
                <a className="printButton" href={join}>
                  {user ? 'My account' : 'Get started free'} <span>→</span>
                </a>
                <a href="#tabs">How it works ↓</a>
              </div>
            </div>
            <Player />
          </div>
          <TearOffs user={user} />
        </div>
        <div className="story">
          <section id="bands" className="frame">
            <div className="leaf">
              <small>01 / THE NOTICEBOARD</small>
              <h2>
                Bassist
                <br /> wanted.
              </h2>
              <p>Must be free on Saturdays. Must own a bass. Bonus points if you sing harmonies.</p>
              <em>Example band notice</em>
            </div>
            <div className="liner">
              <h3>Who’s free when you are?</h3>
              <p>
                Put your instrument, city, genres and rehearsal hours on your profile. See where you
                overlap, then choose who gets your email.
              </p>
              <a href={musician ? '/dashboard' : user ? '/dashboard' : '/register'}>
                {musician
                  ? 'Edit your profile'
                  : user
                    ? 'Check musician access'
                    : 'Make a musician profile'}{' '}
                ↗
              </a>
            </div>
          </section>
          <section id="rooms" className="frame">
            <div className="leaf">
              <small>02 / REHEARSAL SHEET</small>
              <h2>
                Same time
                <br /> next week?
              </h2>
              <p>Bring leads. Bring picks. Somebody please bring the little adapter.</p>
              <em>Note to the group chat</em>
            </div>
            <div className="liner">
              <h3>Get everyone in one room.</h3>
              <p>
                Pick a date in Nepal time. Check the price, reserve a free slot and send the venue
                your deposit reference in Bookings.
              </p>
              <a href={user ? '/dashboard' : '/register'}>
                {user ? 'See rooms' : 'Join to book a room'} ↗
              </a>
            </div>
          </section>
          <section id="gigs" className="frame">
            <div className="leaf">
              <small>03 / ADMIT ONE</small>
              <h2>
                You’re
                <br /> on next.
              </h2>
              <p>One set. Two spare strings. A whole front row of friends.</p>
              <em>Keep this stub</em>
            </div>
            <div className="liner">
              <h3>Let them hear the pitch first.</h3>
              <p>
                Find an open call and write a few lines about your set. Leave names out. For blind
                calls, organisers see who you are once they accept you.
              </p>
              <a href={user ? '/dashboard' : '/register'}>
                {user ? 'Open events' : 'Join to find gigs'} ↗
              </a>
            </div>
          </section>
        </div>
      </main>
      <footer className="frame billBar">
        <Brand />
        <a href="/privacy">Privacy policy</a>
        <a href="/contact">Contact</a>
        
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
export function Lost() {
  return (
    <main className="bill lost">
      <Brand />
      <div>
        <small>404 / OFF THE SETLIST</small>
        <h1>
          Wrong
          <br />
          stage.
        </h1>
        <p>The band’s next door.</p>
        <a className="printButton" href="/">
          Back to TaalMel ↗
        </a>
      </div>
    </main>
  );
}
