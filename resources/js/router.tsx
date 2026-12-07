import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { PageLoader } from '@/components/ui/PageLoader';
import { RouteError } from '@/components/app/RouteError';

// Route-level code splitting: a visitor of the landing page never downloads the admin app.
const page = (loader: () => Promise<{ default: ComponentType }>) => {
    const Component = lazy(loader);
    return (
        <Suspense fallback={<PageLoader />}>
            <Component />
        </Suspense>
    );
};

const PublicLayout = lazy(() => import('@/layouts/PublicLayout'));
const AppLayout = lazy(() => import('@/layouts/AppLayout'));

function Shell({ children }: { children: ReactNode }) {
    return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

/** Only signed-in users of the given role; others go to login (and come back after). */
function RequireRole({ role }: { role: 'customer' | 'admin' }) {
    const { user, booting } = useAuth();
    const location = useLocation();

    if (booting) return <PageLoader />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;

    // Customers must set a transaction PIN before anything else: every money action needs it.
    if (role === 'customer' && !user.has_pin && location.pathname !== '/app/setup-pin') {
        return <Navigate to="/app/setup-pin" replace />;
    }

    return <Outlet />;
}

/** Login / register pages: already signed-in users go straight to their area. */
function GuestOnly() {
    const { user, booting } = useAuth();
    if (booting) return <PageLoader />;
    if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
    return <Outlet />;
}

export const router = createBrowserRouter([
    {
        element: (
            <Shell>
                <PublicLayout />
            </Shell>
        ),
        errorElement: <RouteError />,
        children: [
            { path: '/', element: page(() => import('@/pages/public/Welcome')) },
            { path: '/about', element: page(() => import('@/pages/public/About')) },
            { path: '/contact', element: page(() => import('@/pages/public/Contact')) },
            {
                element: <GuestOnly />,
                children: [
                    { path: '/login', element: page(() => import('@/pages/public/Login')) },
                    { path: '/register', element: page(() => import('@/pages/public/Register')) },
                ],
            },
        ],
    },
    {
        path: '/app',
        element: <RequireRole role="customer" />,
        errorElement: <RouteError />,
        children: [
            {
                element: (
                    <Shell>
                        <AppLayout area="customer" />
                    </Shell>
                ),
                children: [
                    { index: true, element: page(() => import('@/pages/app/Dashboard')) },
                    { path: 'setup-pin', element: page(() => import('@/pages/app/SetupPin')) },
                    { path: 'accounts', element: page(() => import('@/pages/app/Accounts')) },
                    { path: 'transactions', element: page(() => import('@/pages/app/Transactions')) },
                    { path: 'send', element: page(() => import('@/pages/app/SendMoney')) },
                    { path: 'payees', element: page(() => import('@/pages/app/Payees')) },
                    { path: 'cards', element: page(() => import('@/pages/app/Cards')) },
                    { path: 'support', element: page(() => import('@/pages/app/Support')) },
                    { path: 'support/:id', element: page(() => import('@/pages/app/SupportShow')) },
                    { path: 'notifications', element: page(() => import('@/pages/shared/Notifications')) },
                    { path: 'settings', element: page(() => import('@/pages/shared/Settings')) },
                ],
            },
        ],
    },
    {
        path: '/admin',
        element: <RequireRole role="admin" />,
        errorElement: <RouteError />,
        children: [
            {
                element: (
                    <Shell>
                        <AppLayout area="admin" />
                    </Shell>
                ),
                children: [
                    { index: true, element: page(() => import('@/pages/admin/Dashboard')) },
                    { path: 'registrations', element: page(() => import('@/pages/admin/Registrations')) },
                    { path: 'customers', element: page(() => import('@/pages/admin/Customers')) },
                    { path: 'customers/:id', element: page(() => import('@/pages/admin/CustomerShow')) },
                    { path: 'accounts', element: page(() => import('@/pages/admin/Accounts')) },
                    { path: 'transactions', element: page(() => import('@/pages/admin/Transactions')) },
                    { path: 'cards', element: page(() => import('@/pages/admin/Cards')) },
                    { path: 'payees', element: page(() => import('@/pages/admin/Payees')) },
                    { path: 'fees', element: page(() => import('@/pages/admin/Fees')) },
                    { path: 'tickets', element: page(() => import('@/pages/admin/Tickets')) },
                    { path: 'tickets/:id', element: page(() => import('@/pages/admin/TicketShow')) },
                    { path: 'announcements', element: page(() => import('@/pages/admin/Announcements')) },
                    { path: 'messages', element: page(() => import('@/pages/admin/Messages')) },
                    { path: 'audit', element: page(() => import('@/pages/admin/AuditLog')) },
                    { path: 'notifications', element: page(() => import('@/pages/shared/Notifications')) },
                    { path: 'settings', element: page(() => import('@/pages/shared/Settings')) },
                ],
            },
        ],
    },
    { path: '*', element: page(() => import('@/pages/public/NotFound')) },
]);

// Keeps Outlet-based layouts typed for consumers.
export type LayoutArea = 'customer' | 'admin';
