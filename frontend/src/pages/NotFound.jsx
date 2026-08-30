import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <Sprout className="h-10 w-10 text-field-400" />
      <h1 className="text-3xl font-bold text-earth-900">Page not found</h1>
      <p className="max-w-sm text-earth-900/60">
        This field hasn't been planted yet. Let's get you back to familiar ground.
      </p>
      <Link to="/" className="btn-primary">
        Back to Home
      </Link>
    </div>
  );
}
