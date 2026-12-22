import axios from 'axios';
import { authStorage } from './authStorage';

const api = axios.create({
    baseURL: '/api',
    headers: { Accept: 'application/json' },
});

const REF_TTL_MS = 5 * 60 * 1000; // 5 min pour listes de référence et méta
const PAGE_TTL_MS = 30 * 1000; // 30 s pour listes/relevés (vidé dès qu'une écriture a lieu)

const REF_PATTERNS = [
    /^\/suppliers(\?|$)/,
    /^\/clients(\?|$)/,
    /^\/products(\?|$)/,
    /^\/chauffeurs(\?|$)/,
    /\/meta(\?|$)/,
    /^\/supplier-releve\/clients(\?|$)/,
];

const NO_CACHE_PATTERNS = [
    /^\/user(\?|$)/,
    /^\/client-relances\/notifications(\?|$)/,
];

const responseCache = new Map();
const inFlight = new Map();

export function invalidateApiCache() {
    responseCache.clear();
    inFlight.clear();
}

function stableParams(params) {
    if (!params || typeof params !== 'object') return '';
    const keys = Object.keys(params).sort();
    const entries = [];
    for (const k of keys) {
        const v = params[k];
        if (v === undefined || v === null || v === '') continue;
        entries.push([k, Array.isArray(v) ? v.join(',') : String(v)]);
    }
    return JSON.stringify(entries);
}

function cacheKeyFor(url, config) {
    const token = authStorage.get('batixpert_token') || '';
    const tokenTag = token.slice(-12);
    return `${tokenTag}|${url}|${stableParams(config?.params)}`;
}

function ttlFor(url) {
    if (NO_CACHE_PATTERNS.some((re) => re.test(url))) return 0;
    if (REF_PATTERNS.some((re) => re.test(url))) return REF_TTL_MS;
    return PAGE_TTL_MS;
}

api.interceptors.request.use((config) => {
    const token = authStorage.get('batixpert_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    const method = (config.method || 'get').toLowerCase();
    if (method !== 'get' && method !== 'head' && method !== 'options') {
        invalidateApiCache();
    }
    return config;
});

api.interceptors.response.use(
    (r) => {
        const method = (r.config?.method || 'get').toLowerCase();
        if (method !== 'get' && method !== 'head' && method !== 'options') {
            invalidateApiCache();
        }
        return r;
    },
    (error) => {
        if (error.response?.status === 401) {
            invalidateApiCache();
            authStorage.clear();
            const path = window.location.pathname;
            if (!path.includes('/login')) {
                window.location.href = path.startsWith('/app/taches') ? '/app/taches/login' : '/app/login';
            }
        }
        return Promise.reject(error);
    }
);

const rawGet = api.get.bind(api);

api.get = function cachedGet(url, config = {}) {
    const ttl = config?.fresh ? 0 : ttlFor(url);
    if (ttl <= 0) {
        return rawGet(url, config);
    }

    const key = cacheKeyFor(url, config);
    const hit = responseCache.get(key);
    if (hit && Date.now() < hit.expiresAt) {
        return Promise.resolve(hit.response);
    }

    const pending = inFlight.get(key);
    if (pending) {
        return pending;
    }

    const promise = rawGet(url, config)
        .then((res) => {
            responseCache.set(key, { response: res, expiresAt: Date.now() + ttl });
            return res;
        })
        .finally(() => {
            inFlight.delete(key);
        });

    inFlight.set(key, promise);
    return promise;
};

api.invalidateCache = invalidateApiCache;

export default api;
