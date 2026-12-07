import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { AppConfig, Country } from './types';

/** Reference data: fetched once per page load. */
export function useAppConfig() {
    return useQuery({
        queryKey: ['meta', 'config'],
        queryFn: async () => (await api.get<AppConfig>('/meta/config')).data,
        staleTime: Infinity,
    });
}

export function useCountries() {
    return useQuery({
        queryKey: ['meta', 'countries'],
        queryFn: async () => (await api.get<{ data: Country[] }>('/meta/countries')).data.data,
        staleTime: Infinity,
    });
}

/** Unread badge in the header: polled every 30 s while the tab is visible. */
export function useUnreadCount(enabled = true) {
    return useQuery({
        queryKey: ['notifications', 'unread'],
        queryFn: async () => (await api.get<{ unread: number }>('/notifications/unread-count')).data.unread,
        refetchInterval: 30_000,
        refetchIntervalInBackground: false,
        enabled,
    });
}
