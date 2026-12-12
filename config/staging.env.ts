import { EnvironmentConfig } from './index';

/**
 * Staging Environment Configuration
 */
export const stagingConfig: EnvironmentConfig = {
  baseUrl: 'https://cms.demo.katalon.com',
  apiUrl: 'https://api-staging.example.com',
  apiKey: 'reqres_61d5aa9d4c438af8e35b5a5c4bdb',
  defaultTimeout: 10000,
  testTimeout: 60000,
  globalTimeout: 60000,
};
