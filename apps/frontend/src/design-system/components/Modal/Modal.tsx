import { type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useInertOutside } from '../../hooks/useInertOutside';
import { IconButton } from '../IconButton';
import { CloseIcon } from '../icons';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  closeOnOutsidePress?: boolean;
};

export function Modal({ open, ...props }: ModalProps) {
  if (!open) return null;
  return createPortal(<ModalLayer {...props} />, document.body);
}

function ModalLayer({
  onClose,
  title,
  children,
  footer,
  closeLabel = 'Close',
  closeOnOutsidePress = true,
}: Omit<ModalProps, 'open'>) {
  const titleId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  // Inert must be lifted before the focus trap restores focus, so this hook comes first.
  useInertOutside(layerRef, true);
  useFocusTrap(dialogRef, true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      ref={layerRef}
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-scrim"
        onClick={closeOnOutsidePress ? onClose : undefined}
      />
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[92dvh] w-full flex-col rounded-t-card bg-surface pb-[env(safe-area-inset-bottom)] shadow-dialog outline-none motion-safe:animate-sheet-in md:max-w-[480px] md:rounded-card md:pb-0"
      >
        <header className="grid grid-cols-[44px_1fr_44px] items-center border-b border-line p-4 pb-3">
          <IconButton label={closeLabel} variant="quiet" icon={<CloseIcon />} onClick={onClose} />
          <h2 id={titleId} className="m-0 text-center text-[17px] font-bold">
            {title}
          </h2>
          <span />
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5 md:px-8">{children}</div>
        {footer && (
          <footer className="border-t border-line px-6 pt-3.5 pb-6 md:px-8">{footer}</footer>
        )}
      </section>
    </div>
  );
}
