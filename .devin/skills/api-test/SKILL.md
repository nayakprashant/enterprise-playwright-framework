---
name: api-test
description: Write an API automation test for this Playwright framework (constants endpoints, apiHelper wrappers, JSON payloads, request chaining)
argument-hint: "<API URL> <method> [body] [headers] [validations]"
allowed-tools:
  - read
  - edit
  - grep
  - glob
  - exec
permissions:
  allow:
    - Exec(npx playwright test)
    - Exec(npx tsc)
---

Write an API automation test for the enterprise-playwright-framework using its API testing layer. The user may provide API URL(s), HTTP method(s), request body/payload, headers, and expected validations — collect any missing pieces before writing code.

## Framework API layer (already implemented — reuse, do not reinvent)

- `constants/apiEndpoints.ts` — centralized endpoint registry. Each entry is `{ method, path }` with `as const`. Use `{placeholder}` segments for path params (e.g. `/users/{id}`).
- `helpers/apiHelper.ts` — wrapper functions `apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete`, `apiHead`. Signature: `(request, endpoint, options?) => Promise<APIResponse>`. Never call `request.get/post/...` directly in specs.
- `helpers/jsonReader.ts` — `jsonRead<T>(path)` loads JSON payloads from `test-data/`.
- `config/*.env.ts` — `apiUrl` is the base URL, resolved per `TEST_ENV` (default `qa`). Wrappers build `apiUrl + path`.
- `ApiCallOptions` supports all Playwright fetch options: `data` (JSON body), `form`, `multipart`, `params` (query), `headers`, `timeout`, plus `pathParams` for `{placeholder}` substitution.

## Required inputs — ask the user if not provided

1. **API URL/path** — e.g. `GET /api/users/2` or `POST /auth/login`
2. **HTTP method** — GET/POST/PUT/PATCH/DELETE/HEAD
3. **Request body** — JSON payload (or form/multipart), if any
4. **Headers** — auth tokens, content-type, custom headers, if any
5. **Validations** — expected status code, response body fields, headers, etc.
6. **Chaining** — whether this API depends on output from a previous API call (token, created id, etc.)

## Steps

### 1. Register the endpoint in `constants/apiEndpoints.ts`

Group by resource. Reuse an existing entry if it matches; otherwise add one:

```ts
export const API_ENDPOINTS = {
  USERS: {
    GET_BY_ID: { method: 'GET', path: '/api/users/{id}' },
    CREATE:    { method: 'POST', path: '/api/users' },
  },
} as const;
```

If the API lives on a different base URL than `config.apiUrl`, ask the user — do not hardcode hosts in constants.

### 2. Create the payload file (if the API needs a request body)

Place JSON payloads under `test-data/payloads/<name>.json`. Only create the file if the user supplied a body or it is clearly needed; keep payloads free of secrets (use placeholders like `{{TOKEN}}` if needed).

### 3. Create the spec in `tests/api/`

File naming: `tests/api/<resource>.api.spec.ts`. Specs in this folder run under the `api` project — no browser is launched.

```ts
import { test, expect } from '@playwright/test';
import { API_ENDPOINTS } from '../../constants/apiEndpoints';
import { apiGet, apiPost } from '../../helpers/apiHelper';
import { jsonRead } from '../../helpers/jsonReader';

test.describe('<API> Tests', () => {
  test('<scenario>', async ({ request }) => {
    const payload = jsonRead('./test-data/payloads/<name>.json');   // only if body needed

    const response = await apiPost(request, API_ENDPOINTS.AUTH.LOGIN, {
      data: payload,
      headers: { 'x-custom-header': 'value' },   // only if headers given
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.token).toBeTruthy();
  });
});
```

Rules:
- Always destructure `{ request }` from the test fixtures — this is the only Playwright API capability used.
- Pass the endpoint object from `API_ENDPOINTS` — never inline method/path strings.
- Match the wrapper to the endpoint's method (`apiPost` for `method: 'POST'`, etc.) — TypeScript enforces this.
- Use `pathParams` for `{placeholder}` path segments, `params` for query strings.
- Assertions use Playwright `expect` directly on `response.status()`, `await response.json()`, `response.headers()`.

### 4. Request chaining (real-world scenarios)

When APIs depend on each other, chain within a single test by extracting values from earlier responses:

**Auth token chaining** — login once, reuse token in later calls:

```ts
const loginRes = await apiPost(request, API_ENDPOINTS.AUTH.LOGIN, { data: loginPayload });
const { token } = await loginRes.json();

const res = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
  pathParams: { id: '2' },
  headers: { Authorization: `Bearer ${token}` },
});
```

**Resource id chaining** — create then act on the created resource:

```ts
const createRes = await apiPost(request, API_ENDPOINTS.USERS.CREATE, { data: payload });
const { id } = (await createRes.json()).data;

const getRes = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, { pathParams: { id } });
const delRes = await apiDelete(request, API_ENDPOINTS.USERS.DELETE, { pathParams: { id } });
```

**Data passing** — extract any field (`body.data.id`, `body.items[0].id`, nested objects) and feed it into `pathParams`, `params`, `data`, or `headers` of the next call. Keep each step's response in a named variable for readability.

If the same setup (e.g. login) is needed by multiple tests in the file, use `test.beforeAll` to perform it once and store results in outer `let` variables.

### 5. Validate and run

Run only the API project (no browser):

```bash
npx playwright test --project=api
```

Or a single file: `npx playwright test tests/api/<file>.api.spec.ts --project=api`

Fix any failures (wrong expected values, missing headers, endpoint path issues). Report the final spec path and test result to the user.
