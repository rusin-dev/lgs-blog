import { resolveStaticApi } from '@/lib/static-api';
import type { ApiResponse } from '@/types/common';

interface StaticRequestConfig {
    params?: object;
    paramsSerializer?: unknown;
    signal?: AbortSignal;
    method?: string;
    data?: unknown;
}

async function request(
    url: string,
    config: StaticRequestConfig = {}
): Promise<ApiResponse<unknown>> {
    if (config.signal?.aborted) {
        throw new DOMException('Request aborted', 'AbortError');
    }
    return resolveStaticApi(url, config);
}

export const apiFetch = Object.assign(request, {
    get(url: string, config?: StaticRequestConfig) {
        return request(url, { ...config, method: 'GET' });
    },
    post(url: string, data?: unknown, config?: StaticRequestConfig) {
        return request(url, { ...config, method: 'POST', data });
    },
    put(url: string, data?: unknown, config?: StaticRequestConfig) {
        return request(url, { ...config, method: 'PUT', data });
    },
    delete(url: string, config?: StaticRequestConfig) {
        return request(url, { ...config, method: 'DELETE' });
    }
});

/** User-facing message for a failed static API call. */
export function requestErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof DOMException && error.name === 'AbortError') return fallback;
    if (error instanceof Error && error.message.trim()) return error.message.trim();
    return fallback;
}
