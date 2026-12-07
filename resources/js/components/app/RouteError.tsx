import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

/**
 * Router error boundary: a crash while rendering a page shows this instead of a blank
 * screen. Details are shown in development only.
 */
export function RouteError() {
    const error = useRouteError();
    const notFound = isRouteErrorResponse(error) && error.status === 404;
    const detail = error instanceof Error ? error.message : isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : String(error);

    if (import.meta.env.DEV) console.error(error);

    return (
        <div className="grid min-h-svh place-items-center bg-ink-950 px-6 text-ink-100">
            <div className="glass w-full max-w-md rounded-3xl p-8 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-danger-500/15 text-danger-400">
                    <AlertTriangle className="size-7" />
                </div>
                <h1 className="mt-5 font-display text-xl font-semibold text-white">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
                <p className="mt-2 text-sm text-ink-300">
                    {notFound ? 'This page does not exist.' : 'This page hit an unexpected error. Your money and data are safe. Try again, or go back home.'}
                </p>
                {import.meta.env.DEV && !notFound && <pre className="mt-4 overflow-x-auto rounded-xl bg-white/5 p-3 text-left text-xs text-danger-400">{detail}</pre>}
                <div className="mt-6 flex justify-center gap-2">
                    <button
                        onClick={() => window.location.reload()}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-white hover:bg-white/5"
                    >
                        <RotateCw className="size-4" /> Try again
                    </button>
                    <Link to="/" reloadDocument className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-gradient px-4 text-sm font-medium text-white">
                        <Home className="size-4" /> Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
