// Pencerenin arkasındaki cam kıvrımlar. Tamamen dekoratif.
export default function Backdrop() {
  return (
    <svg className="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id="bd-sheet" x1="0.95" y1="0.1" x2="0.2" y2="0.75">
          <stop offset="0" stopColor="var(--bd-light)" stopOpacity="0.7" />
          <stop offset="0.55" stopColor="var(--bd-light)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--bd-light)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bd-fold" x1="0" y1="0.2" x2="1" y2="0">
          <stop offset="0" stopColor="var(--bd-blue)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--bd-blue)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bd-edge" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--bd-light)" />
          <stop offset="1" stopColor="var(--bd-light)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bd-low" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="var(--bd-blue)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--bd-blue)" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path fill="url(#bd-fold)" d="M742 0C700 48 640 84 560 112 700 92 830 40 960 0Z" />
      <path fill="url(#bd-sheet)" d="M742 0C680 70 590 104 455 140 340 170 230 190 120 196 260 120 420 20 560 0Z" />
      <path fill="none" stroke="url(#bd-edge)" strokeWidth="2" d="M742 0C680 70 590 104 455 140" />
      <path fill="url(#bd-low)" d="M0 560C260 640 520 600 760 690S1140 800 1280 700V800H0Z" />
    </svg>
  );
}
