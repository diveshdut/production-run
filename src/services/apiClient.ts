import { clearAuthState, getAccessToken, hasRefreshToken, refreshAccessToken } from './authService';
import { apiBaseUrl } from './apiConfig';
import { stripXssiPrefix } from './responseUtils';
import type { ApiRequestOptions, FrontendApiError } from '../types/api';

export class ApiClientError extends Error {
  readonly error: FrontendApiError;

  constructor(error: FrontendApiError) {
    super(error.message);
    this.name = 'ApiClientError';
    this.error = error;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(stripXssiPrefix(text));
  } catch {
    throw new ApiClientError({
      code: 'SERVER_ERROR',
      message: 'The API returned a response that could not be read as JSON.',
      status: response.status,
      details: text,
    });
  }
}

function errorMessageFromPayload(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) {
    return fallback;
  }

  const data = isRecord(payload.data) ? payload.data : undefined;
  const candidates = [
    payload.errorMessage,
    payload._ERROR_MESSAGE_,
    payload.message,
    payload.error,
    data?.errorMessage,
    data?._ERROR_MESSAGE_,
    data?.message,
    data?.error,
  ];
  const message = candidates.find((candidate) => typeof candidate === 'string' && candidate.trim());
  if (typeof message === 'string') {
    return message;
  }

  const errorList = payload._ERROR_MESSAGE_LIST_ ?? data?._ERROR_MESSAGE_LIST_;
  if (Array.isArray(errorList) && errorList.every((item) => typeof item === 'string')) {
    return errorList.join(' ');
  }

  return fallback;
}

function normalizeHttpError(response: Response, payload: unknown): FrontendApiError {
  const status = response.status;
  if (status === 401) {
    return {
      code: 'AUTH_REQUIRED',
      message: errorMessageFromPayload(payload, 'Your session has expired. Please sign in again.'),
      status,
      details: payload,
    };
  }
  if (status === 403) {
    return {
      code: 'FORBIDDEN',
      message: errorMessageFromPayload(payload, 'You do not have permission to perform this action.'),
      status,
      details: payload,
    };
  }
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      message: errorMessageFromPayload(payload, 'The requested production run could not be found.'),
      status,
      details: payload,
    };
  }
  if (status >= 400 && status < 500) {
    return {
      code: 'VALIDATION_ERROR',
      message: errorMessageFromPayload(payload, 'The request could not be completed. Check the submitted values and try again.'),
      status,
      details: payload,
    };
  }
  if (status >= 500) {
    return {
      code: 'SERVER_ERROR',
      message: errorMessageFromPayload(payload, 'The server could not complete the request. Try again later.'),
      status,
      details: payload,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: errorMessageFromPayload(payload, 'An unexpected API error occurred.'),
    status,
    details: payload,
  };
}

function normalizeNetworkError(error: unknown): FrontendApiError {
  if (error instanceof ApiClientError) {
    return error.error;
  }

  return {
    code: 'NETWORK_ERROR',
    message: error instanceof Error ? error.message : 'Network unavailable. Check your connection and try again.',
    details: error,
  };
}

function unwrapData<T>(payload: unknown): T {
  if (isRecord(payload) && 'data' in payload && isRecord(payload.data)) {
    return payload.data as T;
  }

  return payload as T;
}

function buildHeaders(options: ApiRequestOptions): Headers {
  const headers = new Headers(options.headers);
  const token = getAccessToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return headers;
}

async function sendRequest<T>(path: string, options: ApiRequestOptions, allowRefresh: boolean): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers: buildHeaders(options),
  });
  const payload = await readResponseBody(response);

  if (response.status === 401 && allowRefresh && hasRefreshToken()) {
    const refreshedToken = await refreshAccessToken(apiBaseUrl);
    if (refreshedToken) {
      return sendRequest<T>(path, options, false);
    }
    clearAuthState();
  }

  if (!response.ok) {
    throw new ApiClientError(normalizeHttpError(response, payload));
  }

  return unwrapData<T>(payload);
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  try {
    return await sendRequest<T>(path, options, options.retryOnUnauthorized !== false);
  } catch (error) {
    throw new ApiClientError(normalizeNetworkError(error));
  }
}

export function toFrontendErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    return error.error.message;
  }
  return error instanceof Error ? error.message : fallback;
}
