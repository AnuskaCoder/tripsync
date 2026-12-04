// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { authApi } from './authApi';

const originalAdapter = api.defaults.adapter;
const storage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
};

beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', localStorageMock);
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
});

describe('authApi', () => {
  it('unwraps the backend success envelope before storing login tokens', async () => {
    const authResponse = {
      user: {
        id: 'user-1',
        email: 'traveler@example.com',
        fullName: 'Test Traveler',
        locale: 'en',
        timezone: 'UTC',
      },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };

    api.defaults.adapter = async (config) => ({
      data: {
        success: true,
        data: authResponse,
        message: 'Login successful',
        timestamp: '2026-12-04T00:00:00Z',
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });

    await expect(authApi.login('traveler@example.com', 'password')).resolves.toEqual(authResponse);
    expect(localStorage.getItem('accessToken')).toBe('access-token');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-token');
  });
});
