import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 18, children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg size={16} strokeWidth={2.2} {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

const heart =
  'M12 20s-7-4.3-8.8-8.6C2 8.4 4 5 7.2 5c1.9 0 3.2 1 4.8 2.8C13.6 6 14.9 5 16.8 5 20 5 22 8.4 20.8 11.4 19 15.7 12 20 12 20z';

export function HeartIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d={heart} />
    </Svg>
  );
}

export function HeartFilledIcon(props: IconProps) {
  return (
    <Svg size={13} fill="currentColor" stroke="none" {...props}>
      <path d={heart} />
    </Svg>
  );
}

export function TruckIcon(props: IconProps) {
  return (
    <Svg strokeWidth={1.8} {...props}>
      <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.5" />
      <circle cx="17" cy="17.5" r="1.5" />
    </Svg>
  );
}

export function BagIcon(props: IconProps) {
  return (
    <Svg strokeWidth={1.2} {...props}>
      <path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </Svg>
  );
}
