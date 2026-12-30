import { useEffect, useState } from 'react';
import '../styles/curtain.css';

const entryKey = 'taalmel:curtain-seen';

function firstEntrance(welcome) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (welcome) return true;
  const reload = window.performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
  if (window.location.hash && !reload) return false;
  try {
    // A reload creates a new document, while a route change keeps the same time origin.
    const seen = window.sessionStorage.getItem(entryKey);
    return !seen || (reload && seen !== String(window.performance.timeOrigin));
  } catch {
    return true;
  }
}

export default function Curtain({ welcome = false }) {
  const [visible, show] = useState(() => firstEntrance(welcome));
  useEffect(() => {
    if (!visible) return;
    try {
      if (!welcome) window.sessionStorage.setItem(entryKey, String(window.performance.timeOrigin));
    } catch {
      // Storage can be disabled. Never block the stage.
    }
    const dismiss = () => show(false);
    const events = ['keydown', 'touchmove', 'focusin', 'wheel'];
    events.forEach((event) => window.addEventListener(event, dismiss));
    const fallback = window.setTimeout(dismiss, 3300);
    return () => {
      window.clearTimeout(fallback);
      events.forEach((event) => window.removeEventListener(event, dismiss));
    };
  }, [visible, welcome]);

  if (!visible) return null;
  return (
    <div className="curtain" aria-hidden="true" onClick={() => show(false)}>
      <div
        className="valance"
        onAnimationStart={(event) => event.currentTarget.parentElement.classList.add('lifting')}
        onAnimationEnd={() => show(false)}
      />
      <div className="wing">
        <div className="velvet" />
      </div>
      <div className="wing">
        <div className="velvet" />
      </div>
    </div>
  );
}
