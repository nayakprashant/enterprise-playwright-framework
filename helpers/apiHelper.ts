import { APIRequestContext, APIResponse } from '@playwright/test';
import { getConfig } from '../config';

/**
 * API Helper Functions
 * Thin wrappers around Playwright's APIRequestContext (provided by the `request` test fixture).
 * Tests should use these wrappers instead of calling Playwright request methods directly.
 * All wrappers return the raw APIResponse so tests can assert on status, body, and headers.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';

export interface ApiEndpoint<M extends HttpMethod = HttpMethod> {
  method: M;
  path: string;
}

type FetchOptions = Parameters<APIRequestContext['fetch']>[1];

export type ApiCallOptions = FetchOptions & {
  /** Values substituted into {placeholder} segments of the endpoint path */
  pathParams?: Record<string, string | number>;
};

async function callApi<M extends HttpMethod>(
  request: APIRequestContext,
  endpoint: ApiEndpoint<M>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  const { pathParams, ...requestOptions } = options ?? {};
  const path = resolvePath(endpoint.path, pathParams);
  const url = `${getConfig().apiUrl}${path}`;
  const timeout = requestOptions.timeout ?? getConfig().defaultTimeout;

  console.log(`${endpoint.method} ${url}`);
  const response = await request.fetch(url, {
    ...requestOptions,
    method: endpoint.method,
    timeout,
  });
  console.log(`${endpoint.method} ${url} -> ${response.status()}`);
  return response;
}

function resolvePath(path: string, pathParams?: Record<string, string | number>): string {
  if (!pathParams) {
    return path;
  }
  return Object.entries(pathParams).reduce(
    (resolved, [key, value]) => resolved.replace(`{${key}}`, String(value)),
    path
  );
}

/**
 * Send a GET request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional params, headers, timeout, and pathParams
 */
export async function apiGet(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'GET'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

/**
 * Send a POST request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional data, params, headers, timeout, and pathParams
 */
export async function apiPost(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'POST'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

/**
 * Send a PUT request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional data, params, headers, timeout, and pathParams
 */
export async function apiPut(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'PUT'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

/**
 * Send a PATCH request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional data, params, headers, timeout, and pathParams
 */
export async function apiPatch(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'PATCH'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

/**
 * Send a DELETE request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional params, headers, timeout, and pathParams
 */
export async function apiDelete(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'DELETE'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

/**
 * Send a HEAD request
 * @param request - Playwright APIRequestContext (the `request` test fixture)
 * @param endpoint - Endpoint definition from constants/apiEndpoints
 * @param options - Optional params, headers, timeout, and pathParams
 */
export async function apiHead(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'HEAD'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}
