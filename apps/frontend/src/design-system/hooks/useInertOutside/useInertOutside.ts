import { type RefObject, useEffect } from 'react';

/** Makes every other child of `body` inert while `active`, leaving the layer that holds `ref`. */
export function useInertOutside(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const node = ref.current;
    if (!active || !node) return;

    const made = [...document.body.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement && !el.contains(node) && !el.hasAttribute('inert'),
    );
    made.forEach((el) => el.setAttribute('inert', ''));
    return () => made.forEach((el) => el.removeAttribute('inert'));
  }, [ref, active]);
}
