/** EagleForge — authored SVG icon set. One 1.5px stroke, one weight. No emoji-as-icons. */
import React from 'react';

const S: React.FC<{ d: string; size?: number; className?: string }> = ({ d, size = 16, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export const IconHome = (p: { size?: number; className?: string }) => <S {...p} d="M4 11 12 4l8 7M6 10v9h12v-9" />
/** Two sheets becoming one — the PDF merge action. */
export const IconMerge = (p: { size?: number; className?: string }) => <S {...p} d="M8 3h7l4 4v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM15 3v4h4M4 7v13a1 1 0 0 0 1 1h11" />
/** A grip of dots — the drag affordance label for resizable panes. */
export const IconGrip = (p: { size?: number; className?: string }) => <S {...p} d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
export const IconGrid = (p: { size?: number; className?: string }) => <S {...p} d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />;
export const IconLens = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
  </svg>
);
export const IconControl = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h7M15 18h5" />
    <circle cx="16" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="13" cy="18" r="2" />
  </svg>
);
export const IconVault = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16M9 13h6M9 16h4" />
  </svg>
);
export const IconLab = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M8 3h8" />
  </svg>
);
export const IconUpload = (p: { size?: number; className?: string }) => <S {...p} d="M12 16V4m0 0L7 9m5-5 5 5M4 20h16" />;
export const IconBolt = (p: { size?: number; className?: string }) => <S {...p} d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />;
export const IconExport = (p: { size?: number; className?: string }) => <S {...p} d="M12 4v10m0-10 4 4m-4-4L8 8M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />;
export const IconMic = (p: { size?: number; className?: string }) => (
  <svg className={p?.className} width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const IconScreen = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="12" rx="2" /><path d="M9 21h6M12 17v4" />
  </svg>
);
export const IconStop = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
  </svg>
);
export const IconPlay = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5z" />
  </svg>
);
export const IconCheck = (p: { size?: number; className?: string }) => <S {...p} d="M5 13l4 4L19 7" />;
export const IconWarn = (p: { size?: number }) => (
  <svg width={p?.size ?? 16} height={p?.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 2.5 20h19L12 3z" /><path d="M12 10v4M12 17.5v.5" />
  </svg>
);
export const IconHistory = (p: { size?: number; className?: string }) => <S {...p} d="M12 8v4l3 3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />;
/** Brand mark — a serif "E" inside a thin square (the Final Pack's mark), in the app's own colors via currentColor. */
export const IconBrand = (p: { size?: number }) => (
  <svg width={p?.size ?? 20} height={p?.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="3.5" />
    <path d="M9 7.5h6.5M9 12h5M9 16.5h6.5M9 7.5v9" />
    <path d="M7.5 7.5H9M7.5 16.5H9" strokeWidth="1.2" />
  </svg>
);
