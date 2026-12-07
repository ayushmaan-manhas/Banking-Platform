import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/lib/auth';
import { router } from '@/router';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 20_000,
            retry: (count, error: unknown) => {
                const status = (error as { response?: { status?: number } })?.response?.status;
                return status !== undefined && status < 500 ? false : count < 2;
            },
            refetchOnWindowFocus: true,
        },
    },
});

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <RouterProvider router={router} />
                <Toaster theme="dark" position="top-right" richColors closeButton toastOptions={{ className: 'glass' }} />
            </AuthProvider>
        </QueryClientProvider>
    </StrictMode>,
);
