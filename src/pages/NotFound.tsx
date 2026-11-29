import { Link } from 'react-router-dom';
import { useT } from '../i18n/useT';

export function NotFound() {
  const { tr } = useT();
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="font-mono text-6xl font-bold text-accent-text">404</div>
      <p className="mt-4 text-muted">{tr('notFound')}</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-accent px-4 py-2 font-semibold text-accent-fg">
        {tr('backHome')}
      </Link>
    </div>
  );
}
