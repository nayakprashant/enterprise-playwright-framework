# Enterprise Playwright Framework

A scalable and maintainable Playwright automation framework built with TypeScript.

## Architecture

This framework follows a clean architecture with clear separation of concerns:

```
enterprise-playwright-framework/
├── config/          # Environment-specific configurations
├── constants/       # Centralized constants (e.g., API endpoint definitions)
├── pages/           # Page objects representing application pages
├── helpers/         # Generic helper functions for Playwright interactions and API calls
├── tests/           # Test files
├── test-data/       # Test data files (CSV, JSON payloads, etc.)
├── test-cases/      # Manual test cases and codegen files for AI-assisted test generation
├── ai_prompts/      # AI prompt templates for test generation
├── docs/            # Implementation guides
├── .devin/skills/   # Agent skills (e.g., API test generation)
├── .gitignore       # Git ignore file
└── playwright.config.ts  # Playwright configuration
```

## Configuration

### Environment Configurations

The framework supports multiple environments through the `config/` folder:

- `qa.env.ts` - QA environment
- `staging.env.ts` - Staging environment
- `ci.env.ts` - CI environment

Each environment configuration can define:
- `baseUrl` - Base URL for the application
- `apiUrl` - API base URL
- `defaultTimeout` - Default timeout for element interactions
- `testTimeout` - Maximum timeout for test execution
- `globalTimeout` - Global timeout for test suite
- Additional environment-specific properties (e.g., `apiKey` for API authentication headers)

### Running Tests on Different Environments

Set the `TEST_ENV` environment variable before running tests:

```bash
# Run tests on QA environment (default)
npx playwright test

# Run tests on Staging environment
TEST_ENV=staging npx playwright test

# Run tests on CI environment
TEST_ENV=ci npx playwright test
```

## Page Objects

Page objects are located in the `pages/` folder and contain only locators for application pages:

- **CommonPage.ts** - Page object for common elements shared across all pages (e.g., navigation links)
- **LoginPage.ts** - Page object for login functionality (username, password, login button, error messages)
- **HomePage.ts** - Page object for home/dashboard functionality

### Creating a New Page Object

1. Create a new file in the `pages/` folder
2. Create a class that accepts a `Page` object in the constructor
3. Define locators as readonly properties and initialize them in the constructor
4. Add a public getter for the page object if needed for assertions
5. Prefer role-based locators (e.g., `getByRole`) over XPath/CSS selectors for better maintainability
6. For locators shared across multiple pages, add them to `CommonPage.ts`

Example:

```typescript
import { Page, Locator } from '@playwright/test';

export class HomePage {
  // Locators
  readonly searchInput: Locator;
  readonly searchButton: Locator;

  constructor(private _page: Page) {
    // Prefer role-based locators for better maintainability
    this.searchInput = this._page.getByRole('textbox', { name: 'Search' });
    this.searchButton = this._page.getByRole('button', { name: 'Search' });
  }

  get page() {
    return this._page;
  }
}
```

**Note:** Locators are accessed as `objectName.memberName` from test files (e.g., `homePage.searchInput`).

## Helpers

Generic helper functions are located in the `helpers/genericHelper.ts` file.

These provide lightweight wrappers around common Playwright interactions:

- `click(locator, timeout?)` - Click on an element
- `fill(locator, text, timeout?)` - Fill text into an input
- `getText(locator, timeout?)` - Get text content
- `isVisible(locator, timeout?)` - Check if element is visible
- `waitForVisible(locator, timeout?)` - Wait for element to be visible
- `waitForHidden(locator, timeout?)` - Wait for element to be hidden
- `isEnabled(locator, timeout?)` - Check if element is enabled
- `selectOption(locator, value, timeout?)` - Select dropdown option
- `getAttribute(locator, attributeName, timeout?)` - Get attribute value
- `hover(locator, timeout?)` - Hover over element
- `check(locator, timeout?)` - Check a checkbox
- `uncheck(locator, timeout?)` - Uncheck a checkbox

**Logging:** All helper functions include automatic logging that outputs the locator information and relevant parameters to the console for debugging purposes.

### CSV Reader Helper

The framework includes a CSV reader helper located in `helpers/csvReader.ts` for reading test data from CSV files:

- `csvRead(testIdentifier, testdataFilePath)` - Reads test data from a CSV file based on a test identifier
  - Returns an array of values from the matching row (excluding the test identifier)
  - First column should contain the test identifier
  - Remaining columns contain the test data values

Example CSV format:
```csv
testIdentifier,username,password,expectedUserName
abc101,customer,crz7mrb.KNG3yxv1fbn,hazela1
abc102,customer,crz7mrb.KNG3yxv1fbn01
```

Usage in tests:
```typescript
import { csvRead } from '../helpers/csvReader';

const testData = csvRead('abc101', './test-data/data.csv');
const username = testData[0];
const password = testData[1];
const expectedUserName = testData[2];
```

### JSON Reader Helper

The framework includes a JSON reader helper located in `helpers/jsonReader.ts` for loading JSON files such as API request payloads:

- `jsonRead<T>(jsonFilePath)` - Reads and parses a JSON file (path relative to project root or absolute)

Usage in tests:
```typescript
import { jsonRead } from '../helpers/jsonReader';

const payload = jsonRead('./test-data/payloads/login.json');
```

### Timeout Override

All helper functions accept an optional `timeout` parameter:

```typescript
// Use framework default timeout
await click(button);

// Override with custom timeout
await click(button, 10000);
```

## API Testing

The framework supports API testing through wrapper functions that delegate to Playwright's `APIRequestContext` (the `request` test fixture). Tests never call Playwright request methods directly.

### API Endpoint Definitions

All API endpoints are defined centrally in `constants/apiEndpoints.ts`. Each endpoint specifies the HTTP method and path. The base URL is resolved from `apiUrl` in the environment configuration.

```typescript
export const API_ENDPOINTS = {
  USERS: {
    LIST:      { method: 'GET', path: '/api/users' },
    GET_BY_ID: { method: 'GET', path: '/api/users/{id}' },
  },
} as const;
```

Use `{placeholder}` segments in paths for path parameters (e.g., `/api/users/{id}`).

### API Helper Functions

API wrapper functions are located in `helpers/apiHelper.ts`:

- `apiGet(request, endpoint, options?)` - Send a GET request
- `apiPost(request, endpoint, options?)` - Send a POST request
- `apiPut(request, endpoint, options?)` - Send a PUT request
- `apiPatch(request, endpoint, options?)` - Send a PATCH request
- `apiDelete(request, endpoint, options?)` - Send a DELETE request
- `apiHead(request, endpoint, options?)` - Send a HEAD request

All wrappers:

- Accept the `request` fixture as the first parameter
- Accept an endpoint definition from `constants/apiEndpoints.ts`
- Accept optional `ApiCallOptions` (Playwright fetch options like `data`, `params`, `headers`, `timeout`, plus `pathParams` for `{placeholder}` substitution)
- Return the raw `APIResponse` for assertions in the test
- Log the method, URL, and response status to the console

### JSON Payloads

API request payloads are stored as JSON files under `test-data/payloads/` (create the folder and files as needed) and loaded with the `jsonRead` helper from `helpers/jsonReader.ts`:

```typescript
import { jsonRead } from '../helpers/jsonReader';

const payload = jsonRead('./test-data/payloads/login.json');
```

### Example API Test

API test specs live in `tests/api/` (named `*.api.spec.ts`) and run under the dedicated `api` project — no browser is launched for them.

```typescript
import { test, expect } from '@playwright/test';
import { API_ENDPOINTS } from '../../constants/apiEndpoints';
import { apiGet, apiPost } from '../../helpers/apiHelper';
import { jsonRead } from '../../helpers/jsonReader';
import { getConfig } from '../../config';

test.describe('Users API', () => {
  // Environment-specific credentials/headers come from config, not hardcoded
  const headers = { 'x-api-key': getConfig().apiKey };

  test('should match user details for a randomly selected user', async ({ request }) => {
    // Step 1: GET /api/users?page=2 — extract a random user from the list
    const listResponse = await apiGet(request, API_ENDPOINTS.USERS.LIST, {
      params: { page: 2 },
      headers,
    });
    expect(listResponse.status()).toBe(200);
    const users = (await listResponse.json()).data;
    const selectedUser = users[Math.floor(Math.random() * users.length)];

    // Step 2: chained call — GET /api/users/{id} and compare fields
    const detailResponse = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
      pathParams: { id: selectedUser.id },
      headers,
    });
    expect(detailResponse.status()).toBe(200);
    const detail = (await detailResponse.json()).data;
    expect(detail.id).toBe(selectedUser.id);
    expect(detail.email).toBe(selectedUser.email);
    expect(detail.first_name).toBe(selectedUser.first_name);
    expect(detail.last_name).toBe(selectedUser.last_name);
  });

  // Requires a POST endpoint (e.g. USERS.CREATE) registered in constants/apiEndpoints.ts
  test('should create a resource', async ({ request }) => {
    const payload = jsonRead('./test-data/payloads/create-user.json');

    const response = await apiPost(request, API_ENDPOINTS.USERS.CREATE, {
      data: payload,
    });

    expect(response.status()).toBe(201);
  });
});
```

### Request Chaining

Values extracted from one response can feed the next API call — pass them via `headers`, `pathParams`, `params`, or `data`:

```typescript
// Auth token chaining: login once, reuse the token
const loginRes = await apiPost(request, API_ENDPOINTS.AUTH.LOGIN, { data: payload });
const { token } = await loginRes.json();

const res = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
  pathParams: { id: '2' },
  headers: { Authorization: `Bearer ${token}` },
});
```

For setup shared across multiple tests (e.g. login in `test.beforeAll`), see `tests/api/reqres-users.api.spec.ts` and `docs/api-testing-guide.md` for full patterns.

## Writing Tests

Tests are located in the `tests/` folder and should:

1. Import page objects to access locators
2. Import helper functions for interactions
3. Focus on business scenarios and assertions
4. Avoid hardcoding environment-specific values
5. Access locators as `objectName.memberName` from page objects
6. Use test hooks for setup and teardown operations

### Test Hooks

Playwright supports the following test hooks:

- `test.beforeAll()` - Runs once before all tests in the describe block
- `test.afterAll()` - Runs once after all tests in the describe block
- `test.beforeEach()` - Runs before each test
- `test.afterEach()` - Runs after each test

Example:
```typescript
test.describe('Test Suite', () => {
  test.beforeAll(async () => {
    console.log('Inside beforeAll hook');
  });

  test.afterAll(async () => {
    console.log('Inside afterAll hook');
  });

  test.beforeEach(async ({ page }) => {
    console.log('Inside beforeEach hook');
    // Setup before each test
  });

  test.afterEach(async () => {
    console.log('Inside afterEach hook');
    // Cleanup after each test
  });

  test('example test', async ({ page }) => {
    // Test implementation
  });
});
```

Example:

```typescript
import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { CommonPage } from '../pages/CommonPage';
import { click, isVisible } from '../helpers/genericHelper';

test('should navigate to my account', async ({ page }) => {
  const homePage = new HomePage(page);
  const commonPage = new CommonPage(page);
  await page.goto('/');

  await expect(await isVisible(commonPage.myAccountLink)).toBe(true);
  await click(commonPage.myAccountLink);

  await expect(page).toHaveURL(/.*my-account/);
});
```

### Using Test Data from CSV

Tests can read data from CSV files using the csvReader helper:

```typescript
import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { CommonPage } from '../pages/CommonPage';
import { LoginPage } from '../pages/LoginPage';
import { click, fill, getText, isVisible, waitForVisible } from '../helpers/genericHelper';
import { csvRead } from '../helpers/csvReader';

test.describe('Login Tests', () => {
  const testIdentifier = 'abc101';
  const testData = csvRead(testIdentifier, './test-data/data.csv');

  const USERNAME = testData[0];
  const PASSWORD = testData[1];
  const EXPECTED_USER_NAME = testData[2];

  test('should login successfully', async ({ page }) => {
    const homePage = new HomePage(page);
    const commonPage = new CommonPage(page);
    const loginPage = new LoginPage(page);
    await page.goto('/');

    await click(commonPage.myAccountLink);
    await fill(loginPage.usernameInput, USERNAME);
    await fill(loginPage.passwordInput, PASSWORD);
    await click(loginPage.loginButton);

    const actualUserName = await getText(homePage.userName);
    expect(actualUserName).toBe(EXPECTED_USER_NAME);
  });
});
```

## Running Tests

```bash
# Run all tests
npx playwright test

# Run tests in UI mode
npx playwright test --ui

# Run tests in debug mode
npx playwright test --debug

# Run specific test file
npx playwright test katalon-cms-login.spec.ts
npx playwright test katalon-cms-login-incorrect-password.spec.ts

# Run tests on specific browser
npx playwright test --project=chromium

# Run only API tests (no browser is launched)
npx playwright test --project=api

# Run a specific API spec
npx playwright test tests/api/reqres-users.api.spec.ts --project=api
```

## Adding a New Environment

1. Create a new configuration file in `config/` (e.g., `prod.env.ts`)
2. Export a configuration object implementing `EnvironmentConfig`
3. Import and add it to the `environments` mapping in `config/index.ts`

Example:

```typescript
// config/prod.env.ts
import { EnvironmentConfig } from './index';

export const prodConfig: EnvironmentConfig = {
  baseUrl: 'https://example.com',
  apiUrl: 'https://api.example.com',
  defaultTimeout: 5000,
  testTimeout: 30000,
  globalTimeout: 60000,
};
```

```typescript
// config/index.ts
import { prodConfig } from './prod.env';

const environments: Record<string, EnvironmentConfig> = {
  qa: qaConfig,
  staging: stagingConfig,
  ci: ciConfig,
  prod: prodConfig,  // Add this line
};
```

## Framework Principles

- **Clear separation**: Test logic, page objects (locators), configuration, and utilities are separated
- **Minimal abstraction**: Helpers are lightweight wrappers around Playwright's native functionality
- **Readability**: Tests focus on business scenarios using helper functions
- **Extensibility**: Easy to add new features (database integration, etc.)
- **No hardcoding**: Environment-specific values are in configuration files
- **TypeScript best practices**: Strong typing throughout the framework
- **Page objects as locators**: Page objects contain only locators, not action methods
- **Role-based locators**: Prefer role-based locators (e.g., `getByRole`) over XPath/CSS selectors for better maintainability
- **Automatic logging**: Helper functions include console logging for debugging and traceability
- **Consistent pattern**: Locators accessed as `objectName.memberName` for uniform usage
- **Test data externalization**: Test data stored in external files (CSV, JSON) rather than hardcoded
- **Test hooks**: Proper use of beforeAll, afterAll, beforeEach, afterEach for setup and teardown

## Test Data Management

Test data files are stored in the `test-data/` folder:

- **data.csv** - UI test data with identifiers for easy lookup (CSV format: first column is the test identifier, remaining columns are data values; use the `csvRead` helper)
- **payloads/*.json** - API request payloads loaded via the `jsonRead` helper (create the folder and files as needed)

## Test Cases Folder

The `test-cases/` folder is used to store manual test cases and codegen files for AI-assisted test generation:

- Each test case has its own folder (e.g., `01-login-incorrect-password-check/`)
- Contains manual test case Excel files and codegen recorded steps
- Used with the 1.0.3.md AI prompt for automated test generation
- Example structure:
  ```
  test-cases/
  └── 01-login-incorrect-password-check/
      ├── Manual Test Case.xlsx
      └── codegen.txt
  ```

## Current Test Suite

The framework currently includes the following test suites:

- **katalon-cms-login.spec.ts** - Tests for successful login with valid credentials
- **katalon-cms-login-incorrect-password.spec.ts** - Tests for error message display with incorrect password

Both UI test suites use the HomePage, CommonPage, and LoginPage objects with role-based locators and read test data from CSV files.

API test suites live in `tests/api/` and run under the `api` project (no browser):

- **tests/api/reqres-users.api.spec.ts** - ReqRes API tests: get user by id, and a chained list→detail scenario that picks a random user and validates id/email/name fields

## AI Prompts

AI prompt templates are stored in the `ai_prompts/` folder for generating tests using AI assistants:

- **1.0.3.md** - Template for automating test cases using enhanced codegen steps and existing framework (recommended)
- Prompts include detailed instructions for framework inspection, test implementation, and validation

### Using the 1.0.3.md Prompt

The 1.0.3.md prompt is designed to automate test cases using manual test case Excel files and Playwright codegen recorded steps. It intelligently reuses the existing framework structure and conventions.

#### Preparation Steps

Before using the 1.0.3.md prompt, ensure you have the following prepared:

1. **Manual Test Case Excel File**
   - Create or obtain an Excel file containing the manual test case
   - The file should include: step numbers, descriptions, expected results, and locator information (if available)
   - Place this file in the appropriate test case folder (e.g., `test-cases/01-login-incorrect-password-check/Manual Test Case.xlsx`)

2. **Enhanced Codegen Steps**
   - Run Playwright codegen to record the test steps:
     ```bash
     npx playwright codegen https://your-application-url.com/
     ```
   - Save the generated code to a text file (e.g., `codegen.txt`)
   - Optionally enhance the codegen with comments for clarity (the prompt can work with or without comments)
   - Place this file in the same folder as the Excel file

3. **Configuration Setup**
   - Ensure the `baseUrl` in the appropriate environment config file (e.g., `config/qa.env.ts`) is set to your application URL
   - Verify that timeout values are appropriate for your application

4. **Test Data (Optional)**
   - If your test requires test data (username, password, etc.), prepare a CSV file in the `test-data/` folder
   - Format: `testIdentifier,column1,column2,...`
   - Example:
     ```csv
     abc101,customer,crz7mrb.KNG3yxv1fbn,hazela1
     abc102,customer,crz7mrb.KNG3yxv1fbn01
     ```

5. **Page Object Check**
   - The prompt will automatically check for existing page objects in the `pages/` folder
   - If a page object exists, it will reuse it and add new locators if needed
   - If a page object doesn't exist, it will create one following the framework's pattern

#### Using the Prompt

1. Provide the AI assistant with:
   - The 1.0.3.md prompt content
   - The path to your manual test case Excel file
   - The path to your codegen.txt file

2. The AI will:
   - Inspect the existing framework structure
   - Identify existing page objects and their locators
   - Add new locators to existing page objects or create new ones as needed
   - Create a test file following the framework's conventions
   - Use helper functions from `genericHelper.ts`
   - Implement appropriate assertions
   - Follow the exact selectors from the codegen steps

3. After implementation:
   - Review the generated test file
   - Run the test to verify it works
   - If selectors from codegen don't work, the AI will report the failure (per prompt requirements)
   - Update configuration or test data as needed

#### Example Workflow

```bash
# 1. Create test case folder
mkdir -p test-cases/01-login-incorrect-password-check

# 2. Record test steps with codegen
npx playwright codegen https://cms.demo.katalon.com/

# 3. Save the generated code to codegen.txt in the test case folder

# 4. Place your Manual Test Case.xlsx in the same folder

# 5. If needed, add test data to test-data/data.csv
echo "abc102,customer,crz7mrb.KNG3yxv1fbn01" >> test-data/data.csv

# 6. Provide the prompt, Excel file, and codegen.txt to the AI assistant

# 7. Run the generated test
npx playwright test tests/katalon-cms-login-incorrect-password.spec.ts
```

#### Key Features of 1.0.3.md Prompt

- **Framework Awareness**: Inspects and reuses existing framework structure
- **Page Object Management**: Intelligently reuses existing page objects or creates new ones
- **Locator Accuracy**: Uses exact selectors from codegen (reports failures if they don't work)
- **Helper Function Integration**: Uses framework's helper functions for interactions
- **Test Data Support**: Can read test data from CSV files
- **Configuration Integration**: Uses framework's configuration system
- **Consistent Patterns**: Follows the framework's coding conventions and test structure

### API Test Generation Skill

The `.devin/skills/api-test/SKILL.md` skill generates API tests using the framework's API layer (`constants/apiEndpoints.ts`, `helpers/apiHelper.ts`, `helpers/jsonReader.ts`).

**What it does:**

- Registers the endpoint in `constants/apiEndpoints.ts` (method + path, `{placeholder}` for path params)
- Creates JSON payload files under `test-data/payloads/` when a request body is needed
- Creates the spec in `tests/api/*.api.spec.ts` using only the `apiGet`/`apiPost`/etc. wrappers and the `request` fixture
- Supports request chaining (tokens, created ids passed between calls) and shared setup via `test.beforeAll`
- Runs `npx playwright test --project=api` and fixes failures

**How to use it:** invoke `/api-test` in Devin and provide the API details — URL/path, HTTP method, request body, headers, and expected validations. Anything missing, the skill will ask for.

```text
/api-test GET https://reqres.in/api/users?page=2 then GET /api/users/{id}
validate id, email, first_name, last_name match. Header: x-api-key: <key>
```

A standalone implementation guide for replicating this API layer in other projects is available at `docs/api-testing-guide.md`.

## Future Enhancements

The framework is designed to accommodate future features:

- Database integration utilities
- Custom test execution strategies
- Enhanced reporting
- AI-powered test generation
- Test data management (additional formats: YAML)
- Parallel execution strategies
