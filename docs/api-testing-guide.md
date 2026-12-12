# API Testing Implementation Guide

A step-by-step guide to adding a browser-free API testing layer to a Playwright + TypeScript framework. The pattern centralizes endpoint definitions, wraps Playwright's `APIRequestContext` behind helper functions, externalizes payloads, and runs API tests under a dedicated project that never launches a browser.

## Design principles

- **No direct Playwright calls in tests** — specs call wrapper functions (`apiGet`, `apiPost`, ...); only the wrapper touches `request.fetch`.
- **Endpoints centralized** — all URLs/methods live in one constants file.
- **Payloads externalized** — request bodies live as JSON files in `test-data/`.
- **Environment-driven base URL** — `apiUrl` comes from env config, resolved per `TEST_ENV`.
- **Browser-free execution** — API specs run under a dedicated `api` project using only the `request` fixture.

## Target structure

```
project/
├── constants/
│   └── apiEndpoints.ts        # Centralized endpoint definitions
├── helpers/
│   ├── apiHelper.ts           # Wrapper functions over APIRequestContext
│   └── jsonReader.ts          # JSON payload loader
├── config/
│   └── *.env.ts               # Contains apiUrl per environment
├── test-data/
│   └── payloads/              # JSON request payloads
└── tests/
    └── api/                   # API spec files (*.api.spec.ts)
```

## Prerequisites

- `@playwright/test` installed (`npm i -D @playwright/test`)
- TypeScript enabled in the project

---

## Step 1 — Endpoint constants

Create `constants/apiEndpoints.ts`. Every API is registered once with its HTTP method and path. Use `{placeholder}` segments for path parameters.

```ts
/**
 * API Endpoint Constants
 * Centralized definitions for all API endpoints used across the framework.
 * The base URL is resolved from the environment configuration (config.apiUrl) at runtime.
 * Use {placeholder} segments in paths for path parameters (e.g., '/users/{id}').
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN:  { method: 'POST', path: '/auth/login' },
    LOGOUT: { method: 'POST', path: '/auth/logout' },
  },
  USERS: {
    GET_BY_ID: { method: 'GET',    path: '/api/users/{id}' },
    CREATE:    { method: 'POST',   path: '/api/users' },
    UPDATE:    { method: 'PUT',    path: '/api/users/{id}' },
    DELETE:    { method: 'DELETE', path: '/api/users/{id}' },
  },
} as const;
```

Notes:

- `as const` preserves literal method types — this lets the wrappers enforce method/endpoint matching at compile time.
- Group endpoints by resource (`AUTH`, `USERS`, `ORDERS`, ...).
- Never hardcode hosts here — only paths. The host comes from `apiUrl`.

## Step 2 — API helper wrappers

Create `helpers/apiHelper.ts`. This is the only file that calls Playwright's request API. All wrappers return the raw `APIResponse` so tests assert directly.

```ts
import { APIRequestContext, APIResponse } from '@playwright/test';
import { getConfig } from '../config'; // your env config accessor

/**
 * API Helper Functions
 * Thin wrappers around Playwright's APIRequestContext (the `request` test fixture).
 * Tests should use these wrappers instead of calling Playwright request methods directly.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';

export interface ApiEndpoint<M extends HttpMethod = HttpMethod> {
  method: M;
  path: string;
}

// Derive options type from Playwright's own fetch signature — stays in sync automatically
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

export async function apiGet(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'GET'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

export async function apiPost(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'POST'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

export async function apiPut(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'PUT'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

export async function apiPatch(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'PATCH'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

export async function apiDelete(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'DELETE'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}

export async function apiHead(
  request: APIRequestContext,
  endpoint: ApiEndpoint<'HEAD'>,
  options?: ApiCallOptions
): Promise<APIResponse> {
  return callApi(request, endpoint, options);
}
```

How it works:

- `callApi` is the single internal function — it resolves `{placeholder}` path params, builds the full URL from `apiUrl`, applies the framework default timeout, delegates to `request.fetch`, logs method/URL/status, and returns the response.
- `ApiCallOptions` inherits every Playwright fetch option (`data`, `form`, `multipart`, `params`, `headers`, `timeout`, `failOnStatusCode`, ...) and adds `pathParams`.
- Each public wrapper constrains the endpoint's method literal — `apiPost` rejects a `GET` endpoint at compile time.
- Adapt `getConfig()` to your project's config accessor; any module exposing `{ apiUrl, defaultTimeout }` works.

## Step 3 — JSON payload reader

Create `helpers/jsonReader.ts` (mirrors a CSV reader pattern if you have one):

```ts
import * as fs from 'fs';
import * as path from 'path';

/**
 * JSON Reader Helper
 * Reads JSON files (e.g., API request payloads) from the test-data folder
 */
export function jsonRead<T = any>(jsonFilePath: string): T {
  const absolutePath = path.isAbsolute(jsonFilePath)
    ? jsonFilePath
    : path.join(process.cwd(), jsonFilePath);

  const content = fs.readFileSync(absolutePath, 'utf-8');
  return JSON.parse(content) as T;
}
```

## Step 4 — Environment config

Ensure each env config exposes `apiUrl` (and `defaultTimeout` if you use it):

```ts
// config/qa.env.ts
export const qaConfig: EnvironmentConfig = {
  baseUrl: 'https://app.example.com',
  apiUrl: 'https://api-qa.example.com',   // <-- API base URL
  defaultTimeout: 30000,
  testTimeout: 120000,
  globalTimeout: 60000,
};
```

## Step 5 — Playwright config: dedicated `api` project

Add an `api` project that matches only API specs, and exclude that folder from browser projects so specs don't run multiple times:

```ts
projects: [
  {
    name: 'chromium',
    testIgnore: '**/api/**',
    use: { ...devices['Desktop Chrome'] },
  },
  {
    name: 'firefox',
    testIgnore: '**/api/**',
    use: { ...devices['Desktop Firefox'] },
  },
  {
    name: 'webkit',
    testIgnore: '**/api/**',
    use: { ...devices['Desktop Safari'] },
  },
  {
    name: 'api',
    testMatch: '**/api/**/*.spec.ts',
    use: {},   // no browser device — request fixture only
  },
]
```

Why this works: Playwright launches browsers lazily — only when a test uses `page`/`context`. A test using only `{ request }` never starts a browser. The dedicated project also prevents API specs from running once per browser engine.

## Step 6 — Payload files

Create `test-data/payloads/` and add one JSON file per request body:

```json
// test-data/payloads/login.json
{
  "username": "customer",
  "password": "secret"
}
```

## Step 7 — Writing specs

Place specs in `tests/api/` named `*.api.spec.ts`. Template:

```ts
import { test, expect } from '@playwright/test';
import { API_ENDPOINTS } from '../../constants/apiEndpoints';
import { apiGet, apiPost, apiDelete } from '../../helpers/apiHelper';
import { jsonRead } from '../../helpers/jsonReader';

test.describe('Users API', () => {

  test('should get user by id', async ({ request }) => {
    const response = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
      pathParams: { id: '2' },
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data.id).toBe(2);
  });

  test('should create a user', async ({ request }) => {
    const payload = jsonRead('./test-data/payloads/create-user.json');

    const response = await apiPost(request, API_ENDPOINTS.USERS.CREATE, {
      data: payload,
    });

    expect(response.status()).toBe(201);
  });
});
```

### Options reference

| Option | Purpose | Example |
|---|---|---|
| `data` | JSON request body (auto-serialized, sets `content-type: application/json`) | `{ data: payload }` |
| `form` | URL-encoded form body | `{ form: { user: 'a', pass: 'b' } }` |
| `multipart` | File uploads | `{ multipart: formData }` |
| `params` | Query string parameters | `{ params: { page: 1, active: true } }` |
| `headers` | Custom headers (auth, content-type, ...) | `{ headers: { Authorization: 'Bearer x' } }` |
| `pathParams` | Substitutes `{placeholder}` in endpoint path | `{ pathParams: { id: '2' } }` |
| `timeout` | Per-request timeout (ms); defaults to framework `defaultTimeout` | `{ timeout: 10000 }` |

### Assertions

Wrappers return the raw `APIResponse` — assert with Playwright `expect`:

```ts
expect(response.status()).toBe(200);
expect(response.headers()['content-type']).toContain('application/json');

const body = await response.json();          // parsed JSON body
expect(body.data.id).toBe(2);
expect(body.data.email).toBeTruthy();

const text = await response.text();          // raw text
```

## Request chaining

Real-world flows chain APIs: extract values from one response and feed them into the next call's `pathParams`, `params`, `data`, or `headers`.

### Auth token chaining

```ts
const loginRes = await apiPost(request, API_ENDPOINTS.AUTH.LOGIN, {
  data: jsonRead('./test-data/payloads/login.json'),
});
const { token } = await loginRes.json();

const res = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
  pathParams: { id: '2' },
  headers: { Authorization: `Bearer ${token}` },
});
```

### Resource id chaining (create → read → delete)

```ts
const createRes = await apiPost(request, API_ENDPOINTS.USERS.CREATE, { data: payload });
const { id } = (await createRes.json()).data;

const getRes = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, { pathParams: { id } });
await apiDelete(request, API_ENDPOINTS.USERS.DELETE, { pathParams: { id } }); // cleanup
```

### Shared setup across tests

If several tests in a file need the same login/session, do it once in `beforeAll`:

```ts
let authToken: string;

test.beforeAll(async ({ request }) => {
  const res = await apiPost(request, API_ENDPOINTS.AUTH.LOGIN, { data: loginPayload });
  authToken = (await res.json()).token;
});

test('uses token', async ({ request }) => {
  const res = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
    pathParams: { id: '2' },
    headers: { Authorization: `Bearer ${authToken}` },
  });
  expect(res.status()).toBe(200);
});
```

## Running

```bash
npx playwright test --project=api                          # all API tests, no browser
npx playwright test tests/api/users.api.spec.ts --project=api   # single file
TEST_ENV=staging npx playwright test --project=api          # different environment
```

## Checklist

- [ ] Endpoint added to `constants/apiEndpoints.ts` with correct method/path
- [ ] Payload JSON created under `test-data/payloads/` (if body needed)
- [ ] Spec placed in `tests/api/*.api.spec.ts` using only wrapper functions
- [ ] `pathParams` used for `{placeholder}` segments; `params` for query strings
- [ ] Headers passed via `options.headers` (e.g., auth tokens from chained calls)
- [ ] Assertions cover status code and relevant response body fields
- [ ] `npx playwright test --project=api` passes
