import { test, expect } from '@playwright/test';
import { API_ENDPOINTS } from '../../constants/apiEndpoints';
import { apiGet } from '../../helpers/apiHelper';
import { getConfig } from '../../config';

/**
 * ReqRes API Test Suite
 * GET https://reqres.in/api/users/2
 */
test.describe('ReqRes API Tests', () => {

  const headers = { 'x-api-key': getConfig().apiKey };

  test('should get user by id', async ({ request }) => {
    const response = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
      pathParams: { id: '2' },
      headers,
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    console.log(body);
    expect(body.data.id).toBe(2);
    expect(body.data.email).toBe('janet.weaver@reqres.in');
    expect(body.data.first_name).toBe('Janet');
  });

  test('should match user details for a randomly selected user from the list', async ({ request }) => {
    // Step 1: GET /api/users?page=2 — fetch the user list
    const listResponse = await apiGet(request, API_ENDPOINTS.USERS.LIST, {
      params: { page: 2 },
      headers,
    });

    expect(listResponse.status()).toBe(200);

    const listBody = await listResponse.json();
    const users = listBody.data;
    expect(users.length).toBeGreaterThan(0);

    // Pick a random user — id, email, first_name, last_name stored in temp variable
    const selectedUser = users[Math.floor(Math.random() * users.length)];

    // Step 2: GET /api/users/{id} — validate details match the list entry
    const detailResponse = await apiGet(request, API_ENDPOINTS.USERS.GET_BY_ID, {
      pathParams: { id: selectedUser.id },
      headers,
    });

    expect(detailResponse.status()).toBe(200);

    const detailBody = await detailResponse.json();
    expect(detailBody.data.id).toBe(selectedUser.id);
    expect(detailBody.data.email).toBe(selectedUser.email);
    expect(detailBody.data.first_name).toBe(selectedUser.first_name);
    expect(detailBody.data.last_name).toBe(selectedUser.last_name);
  });
});
