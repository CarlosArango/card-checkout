import { Link, Outlet } from 'react-router';
import { focusRing } from '../../design-system';

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center px-5 py-4 md:px-8">
        <Link
          to="/"
          aria-label="Tiendita, go to the store"
          className={`rounded-full text-xl font-extrabold tracking-[-0.03em] text-ink no-underline ${focusRing}`}
        >
          tiendita<span className="text-primary">.</span>
        </Link>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
