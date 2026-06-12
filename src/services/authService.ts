import type { AuthTokenResponse } from '../types/api';
import { apiBaseUrl } from './apiConfig';
import { readJsonResponse } from './responseUtils';

interface AuthState {
  accessToken: string;
  refreshToken: string;
}

let authState: AuthState | null = null;
let refreshPromise: Promise<string | null> | null = null;

function readTokenValue(payload: Record<string, unknown>, snakeKey: string, camelKey: string): string | undefined {
  const value = payload[snakeKey] ?? payload[camelKey];
  return typeof value === 'string' && value ? value : undefined;
}

function normalizeTokenResponse(payload: unknown): AuthTokenResponse {
  const tokenPayload = typeof payload === 'object' && payload !== null && 'data' in payload
    ? (payload as { data: unknown }).data
    : payload;

  if (typeof tokenPayload !== 'object' || tokenPayload === null) {
    throw new Error('Authentication response did not include token data.');
  }

  const tokenRecord = tokenPayload as Record<string, unknown>;
  const accessToken = readTokenValue(tokenRecord, 'access_token', 'accessToken');

  if (!accessToken) {
    throw new Error('Authentication response did not include an access token.');
  }

  const refreshToken = readTokenValue(tokenRecord, 'refresh_token', 'refreshToken');
  const expiresValue = tokenRecord.expires_in ?? tokenRecord.expiresIn;

  return {
    accessToken,
    refreshToken,
    expiresIn: typeof expiresValue === 'number' ? expiresValue : undefined,
  };
}

export function getAccessToken(): string | null {
  return authState?.accessToken ?? null;
}

export function hasRefreshToken(): boolean {
  return Boolean(authState?.refreshToken);
}

export function isAuthenticated(): boolean {
  return Boolean(authState?.accessToken);
}

export function setAuthTokens(tokens: AuthTokenResponse): void {
  authState = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken ?? authState?.refreshToken ?? '',
  };
}

export function clearAuthState(): void {
  authState = null;
  refreshPromise = null;
}

export async function authenticateWithBasicCredentials(username: string, password: string): Promise<AuthTokenResponse> {
  const response = await fetch(`${apiBaseUrl}/auth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${window.btoa(`${username}:${password}`)}`,
    },
  });
  const payload = await readJsonResponse(response);

  if (!response.ok) {
    throw new Error('Authentication failed.');
  }

  const tokens = normalizeTokenResponse(payload);
  setAuthTokens(tokens);
  return tokens;
}

export async function refreshAccessToken(baseUrl: string): Promise<string | null> {
  if (!authState?.refreshToken) {
    clearAuthState();
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = fetch(`${baseUrl}/auth/refresh-token`, {
      method: 'POST',
      headers: {
        'Refresh-Token': authState.refreshToken,
      },
    })
      .then(async (response) => {
        const payload = await readJsonResponse(response);
        if (!response.ok) {
          clearAuthState();
          return null;
        }

        const tokens = normalizeTokenResponse(payload);
        setAuthTokens(tokens);
        return tokens.accessToken;
      })
      .catch(() => {
        clearAuthState();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
