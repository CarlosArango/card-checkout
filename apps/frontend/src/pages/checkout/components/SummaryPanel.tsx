import { type ReactNode, useEffect, useId, useRef } from 'react';
import { CloseIcon, IconButton, useFocusTrap } from '../../../design-system';

type SummaryPanelProps = {
  /** Undefined while the summary can't be closed. */
  onClose?: () => void;
  children: ReactNode;
  footer: ReactNode;
};

/** The dialog inside the backdrop, a child of it so that closing lifts inert before focus returns. */
export function SummaryPanel({ onClose, children, footer }: SummaryPanelProps) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  useFocusTrap(ref, true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // The focused control may be gone after an update, such as Pay once the payment is refused.
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
  });

  return (
    <section
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="mx-4 flex max-h-[calc(100%-2rem)] w-full max-w-[480px] flex-col rounded-card bg-surface shadow-dialog outline-none"
    >
      <header className="grid min-h-[72px] grid-cols-[44px_1fr_44px] items-center border-b border-line p-4 pb-3">
        {onClose ? (
          <IconButton label="Close" variant="quiet" icon={<CloseIcon />} onClick={onClose} />
        ) : (
          <span />
        )}
        <h2 id={titleId} className="m-0 text-center text-[17px] font-bold">
          Summary
        </h2>
        <span />
      </header>
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5 md:px-8">{children}</div>
      <footer className="flex flex-col gap-3 border-t border-line px-5 pt-3.5 pb-5 md:px-8">
        {footer}
      </footer>
    </section>
  );
}
