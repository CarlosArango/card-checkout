import { type ReactNode, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useInertOutside } from '../../hooks/useInertOutside';

export function Backdrop({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useInertOutside(ref, true);
  return createPortal(
    <div
      ref={ref}
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-center justify-center bg-scrim pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      {children}
    </div>,
    document.body,
  );
}
