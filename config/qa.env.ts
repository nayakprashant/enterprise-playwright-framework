import { EnvironmentConfig } from './index';

/**
 * QA Environment Configuration
 */
export const qaConfig: EnvironmentConfig = {
  baseUrl: 'https://cms.demo.katalon.com',
  apiUrl: 'https://reqres.in',
  apiKey: 'reqres_61d5aa9d4c438af8e35b5a5c4bdb',
  defaultTimeout: 30000,
  testTimeout: 120000,
  globalTimeout: 60000,
};
