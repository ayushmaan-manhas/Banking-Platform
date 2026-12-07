import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

/**
 * API client shared by every screen.
 *
 * - The access token (15 min JWT) lives in memory only, never in localStorage, so an XSS
 *   payload cannot read a long-lived credential from storage.
 * - The refresh token is an httpOnly, SameSite=Strict cookie scoped to /api/v1/auth, set by
 *   the server because we send X-Client: web (mobile apps get it in the JSON body instead).
 * - When a request fails with 401 the client refreshes ONCE, even if ten requests failed at
 *   the same time (single-flight), then replays them. Refresh tokens are single-use, so two
 *   parallel refreshes would trip the server's reuse detection and end the session.
 * - Two TABS refreshing at the same moment share one cookie: the loser gets 409
 *   REFRESH_RACE (not a theft alarm) and simply retries with the cookie the winner received.
 * - The token is refreshed proactively a minute before it expires, and signing out in one
 *   tab signs out every tab (BroadcastChannel).
 */

export type ApiUser = {
    id: string;
    role: 'customer' | 'admin';
    status: string;
    type: 'individual' | 'business';
    first_name: string;
    last_name: string;
    name: string;
    display_name: string;
    business_name: string | null;
    email: string;
    phone: string | null;
    date_of_birth: string | null;
    nationality: string | null;
    address: { street: string | null; postal_code: string | null; city: string | null; country: string | null };
    registration_number: string | null;
    vat_number: string | null;
    has_pin: boolean;
    pin_locked_until: string | null;
    last_login_at: string | null;
    created_at: string | null;
};

export type TokenResponse = {
    access_token: string;
    token_type: 'Bearer';
    expires_in: number;
    user: ApiUser;
};

export type ApiErrorBody = {
    message: string;
    code?: string;
    errors?: Record<string, string[]>;
    context?: Record<string, unknown>;
};

export type PageMeta = { current_page: number; last_page: number; per_page: number; total: number };
export type Paginated<T> = { data: T[]; meta: PageMeta };

let accessToken: string | null = null;
let refreshing: Promise<TokenResponse | null> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<(token: TokenResponse | null) => void>();
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('banktech-auth') : null;

export const api = axios.create({
    baseURL: '/api/v1',
    withCredentials: true,
    headers: { Accept: 'application/json', 'X-Client': 'web', 'X-Requested-With': 'XMLHttpRequest' },
});

export function setSession(tokens: TokenResponse | null, broadcast = false): void {
    accessToken = tokens?.access_token ?? null;
    clearTimeout(refreshTimer);

    if (tokens) {
        // Renew one minute early so polling never hits an expired token.
        refreshTimer = setTimeout(() => void refreshSession(), Math.max(10, tokens.expires_in - 60) * 1000);
    } else if (broadcast) {
        channel?.postMessage('logout');
    }

    listeners.forEach((fn) => fn(tokens));
}

channel?.addEventListener('message', (event) => {
    if (event.data === 'logout' && accessToken) setSession(null);
});

export function onSessionChange(fn: (tokens: TokenResponse | null) => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Exchange the refresh cookie for a new token pair. Concurrent callers share one request. */
export function refreshSession(): Promise<TokenResponse | null> {
    const attempt = () =>
        axios.post<TokenResponse>('/api/v1/auth/refresh', {}, { withCredentials: true, headers: { Accept: 'application/json', 'X-Client': 'web' } });

    refreshing ??= attempt()
        .catch(async (error: AxiosError<ApiErrorBody>) => {
            if (error.response?.data?.code === 'REFRESH_RACE') {
                await sleep(400);
                return attempt();
            }
            throw error;
        })
        .then((res) => {
            setSession(res.data);
            return res.data;
        })
        .catch(() => {
            setSession(null);
            return null;
        })
        .finally(() => {
            refreshing = null;
        });

    return refreshing;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
    return config;
});

api.interceptors.response.use(
    (res) => res,
    async (error: AxiosError<ApiErrorBody>) => {
        const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
        const isAuthCall = original?.url?.startsWith('/auth/login') || original?.url?.startsWith('/auth/refresh');

        if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
            original._retried = true;
            const tokens = await refreshSession();
            if (tokens) return api(original);
        }

        return Promise.reject(error);
    },
);

/** Human message for a failed request: field errors first, then the server message. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
    if (axios.isAxiosError<ApiErrorBody>(error)) {
        const body = error.response?.data;
        const first = body?.errors ? Object.values(body.errors)[0]?.[0] : undefined;
        if (first) return first;
        if (body?.message) return body.message;
        if (!error.response) return 'Cannot reach BankTech. Check your connection.';
    }
    return fallback;
}

/** The stable machine-readable error code (INSUFFICIENT_FUNDS, PIN_LOCKED ...). */
export function errorCode(error: unknown): string | undefined {
    return axios.isAxiosError<ApiErrorBody>(error) ? error.response?.data?.code : undefined;
}

export function errorStatus(error: unknown): number | undefined {
    return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function fieldErrors(error: unknown): Record<string, string> {
    if (axios.isAxiosError<ApiErrorBody>(error) && error.response?.data?.errors) {
        return Object.fromEntries(Object.entries(error.response.data.errors).map(([k, v]) => [k, v[0]]));
    }
    return {};
}

/**
 * Money actions need a single-use action token (step-up). Ask the user for their PIN,
 * exchange it for a token bound to one scope, then send it with exactly one request.
 */
export type StepUpScope = 'payment' | 'payee' | 'card_reveal';

export async function stepUp(pin: string, scope: StepUpScope): Promise<string> {
    const res = await api.post<{ action_token: string }>('/auth/step-up', { pin, scope });
    return res.data.action_token;
}

/** Authenticated download (statements, documents): fetch as a blob, then save it. */
export async function downloadFile(url: string, fallbackName: string, params?: Record<string, string>): Promise<void> {
    const res = await api.get<Blob>(url, { params, responseType: 'blob' });
    const disposition = String(res.headers['content-disposition'] ?? '');
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    const name = match ? decodeURIComponent(match[1]) : fallbackName;

    const href = URL.createObjectURL(res.data);
    const link = Object.assign(document.createElement('a'), { href, download: name });
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Open a protected file (PDF / image) in a new tab via a blob URL. */
export async function openFile(url: string): Promise<void> {
    const tab = window.open('', '_blank');
    const res = await api.get<Blob>(url, { responseType: 'blob' });
    const href = URL.createObjectURL(res.data);
    if (tab) tab.location.href = href;
    else window.location.href = href;
}
