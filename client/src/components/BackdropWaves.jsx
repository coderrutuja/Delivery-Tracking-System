export default function BackdropWaves() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 1440 900">
      <defs>
        <linearGradient id="g1" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#f7de4f" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f7de4f" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="g2" x1="1" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#624828" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#624828" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <path d="M0,120 C240,200 420,40 720,120 C1020,200 1200,80 1440,140 L1440,0 L0,0 Z" fill="url(#g1)" />
      <path d="M0,260 C260,320 420,180 720,260 C1020,340 1200,220 1440,280 L1440,0 L0,0 Z" fill="url(#g2)" />
      <path d="M0,420 C220,460 420,360 720,420 C1020,480 1220,420 1440,460 L1440,0 L0,0 Z" fill="url(#g1)" />
    </svg>
  );
}
