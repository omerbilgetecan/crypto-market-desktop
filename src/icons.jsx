// Çizgi ikonlar (24x24, currentColor).
const PATHS = {
  chart: <><rect x="3.5" y="11" width="4" height="9" rx="1" /><rect x="10" y="4" width="4" height="16" rx="1" /><rect x="16.5" y="8" width="4" height="12" rx="1" /></>,
  star: <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.2 1.8" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M10.3 3h3.4l.6 2.5 1.9 1.1 2.5-.7 1.7 2.9-1.9 1.8v2.8l1.9 1.8-1.7 2.9-2.5-.7-1.9 1.1-.6 2.5h-3.4l-.6-2.5-1.9-1.1-2.5.7-1.7-2.9 1.9-1.8v-2.8L3.6 8.8l1.7-2.9 2.5.7 1.9-1.1z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  link: <><circle cx="12" cy="12" r="9.5" /><path d="m10.7 13.3 2.6-2.6M11.3 9.2l1.1-1.1a2.45 2.45 0 0 1 3.5 3.5l-1.1 1.1M12.7 14.8l-1.1 1.1a2.45 2.45 0 0 1-3.5-3.5l1.1-1.1" /></>,
  trend: <path d="m3 17 6-6 4 4 8-8.5M15 6h6v6" />,
  bolt: <path d="M13.5 2.5 5 13.5h6L9.5 21.5l9-11.5h-6z" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  chevronUp: <path d="m6 15 6-6 6 6" />,
  exit: <><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h8A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 9 18.5V16" /><path d="M4 12h11M12 8.8l3.2 3.2-3.2 3.2" /></>,
  trophy: <><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H3.5V7A3.5 3.5 0 0 0 7 10.5M17 5.5h3.5V7a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8 20c0-2 1.5-3 4-3s4 1 4 3z" /></>,
  down: <path d="M12 4v16M5.5 13.5 12 20l6.5-6.5" />,
  up: <path d="M12 20V4M5.5 10.5 12 4l6.5 6.5" />,
  play: <path d="M6 4.5v15l13-7.5z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.1" /></>,
  wallet: <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H20V8H4.6" /><path d="M16 13.7v.1" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.6-4 3.5-6 7.5-6s6.9 2 7.5 6" /></>,
};

export default function Icon({ name, size = 22, filled = false }) {
  return (
    <svg
      className="ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  );
}
