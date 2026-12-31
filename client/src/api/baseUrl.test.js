import { describe, it, expect } from 'vitest';
import { resolveApiBaseUrl } from './baseUrl';

describe('resolveApiBaseUrl', () => {
    it('uses the explicit VITE_API_URL when provided', () => {
        expect(resolveApiBaseUrl({ VITE_API_URL: 'https://api.example.com/api/v1', PROD: true })).toBe(
            'https://api.example.com/api/v1'
        );
    });

    it('trims surrounding whitespace from VITE_API_URL', () => {
        expect(resolveApiBaseUrl({ VITE_API_URL: '  https://api.example.com/api/v1  ', PROD: true })).toBe(
            'https://api.example.com/api/v1'
        );
    });

    it('falls back to the same-origin /api/v1 path in development', () => {
        expect(resolveApiBaseUrl({ VITE_API_URL: '', PROD: false })).toBe('/api/v1');
    });

    it('falls back to the same-origin /api/v1 path in production when VITE_API_URL is unset', () => {
        expect(resolveApiBaseUrl({ VITE_API_URL: '', PROD: true })).toBe('/api/v1');
        expect(resolveApiBaseUrl({ VITE_API_URL: '   ', PROD: true })).toBe('/api/v1');
    });
});
