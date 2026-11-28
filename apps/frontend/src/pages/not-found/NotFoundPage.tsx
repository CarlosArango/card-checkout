import { Link } from 'react-router';
import { buttonStyles } from '../../design-system';

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 px-5 py-16 text-center">
      <h1 className="m-0 text-3xl font-bold tracking-[-0.03em]">Page not found</h1>
      <p className="m-0 text-base text-muted">The page you opened doesn't exist.</p>
      <Link to="/" className={buttonStyles('secondary')}>
        Back to the store
      </Link>
    </section>
  );
}
