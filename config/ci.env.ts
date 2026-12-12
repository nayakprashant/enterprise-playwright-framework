import { EnvironmentConfig } from './index';

/**
 * CI Environment Configuration
 */
export const ciConfig: EnvironmentConfig = {
  baseUrl: 'https://cms.demo.katalon.com',
  apiUrl: 'https://api-ci.example.com',
  apiKey: 'reqres_615aa9d4c438af8e35b5a5c4bdb',
  defaultTimeout: 30000,
  testTimeout: 120000,
  globalTimeout: 60000,
};
