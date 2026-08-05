import type { SVGProps } from "react";

/**
 * Hand-drawn icon set. Geometric, 24px grid, 1.5 stroke, butt caps, miter joins —
 * deliberately unlike the rounded-cap stock sets. These six carry the app;
 * lucide fills in the long tail.
 */

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 20, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Completion — the throw switch, thrown. */
export function IconThrow(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2" y="6" width="20" height="12" rx="1" />
      <rect x="12.5" y="8" width="7.5" height="8" fill="currentColor" stroke="none" />
      <path d="M5 10v4M8 10v4" />
    </Icon>
  );
}

/** Not today — placed in tomorrow's tray, not discarded. */
export function IconDefer(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3v10" />
      <path d="M8 10l4 4 4-4" />
      <path d="M3 15v4h18v-4" />
    </Icon>
  );
}

/** Triage — floors only, resting on the floor line. */
export function IconTriage(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 6h12M6 11h12M6 16h12" />
      <path d="M2 20h20" strokeWidth={2} />
    </Icon>
  );
}

/** Debug — find the spike in the trace. */
export function IconDebug(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 12h5l2.5-6L12 18l2.5-6H22" />
      <rect x="10.5" y="16.5" width="3" height="3" fill="currentColor" stroke="none" />
    </Icon>
  );
}

/** Session — a bounded block of time. */
export function IconSession(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 3H3v18h4M17 3h4v18h-4" />
      <path d="M10 8l6 4-6 4z" fill="currentColor" stroke="none" />
    </Icon>
  );
}

/** Floor — the minimum that keeps a lane alive. */
export function IconFloor(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8" y="10" width="8" height="8" />
      <path d="M2 18h20" strokeWidth={2} />
      <path d="M5 20v2M19 20v2" />
    </Icon>
  );
}

/* --------------------------- navigation glyphs --------------------------- */

export function IconBoard(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 6h13M2 12h8M2 18h17" strokeWidth={2} />
      <path d="M16 3v18" />
    </Icon>
  );
}

export function IconList(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 4v16" strokeWidth={2} />
      <path d="M7 7h14M7 12h14M7 17h9" />
    </Icon>
  );
}

export function IconLedger(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 5v14M9 5v14M13 5v14M17 5v14" />
      <path d="M3 18L20 6" strokeWidth={2} />
    </Icon>
  );
}

export function IconWeek(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="5" width="18" height="16" />
      <path d="M3 10h18M9 10v11M15 10v11" />
      <path d="M7 2v4M17 2v4" />
    </Icon>
  );
}

export function IconSettings(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 7h18M3 12h18M3 17h18" />
      <rect x="7" y="4.5" width="3" height="5" fill="currentColor" stroke="none" />
      <rect x="14" y="9.5" width="3" height="5" fill="currentColor" stroke="none" />
      <rect x="9" y="14.5" width="3" height="5" fill="currentColor" stroke="none" />
    </Icon>
  );
}

/** The mark: three lanes of load against a capacity notch. */
export function BallastMark({ size = 24, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="4" width="13" height="4" fill="var(--lane-work)" />
      <rect x="2" y="10" width="8" height="4" fill="var(--lane-mind)" />
      <rect x="2" y="16" width="17" height="4" fill="var(--lane-body)" />
      <path d="M16 2v20" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
