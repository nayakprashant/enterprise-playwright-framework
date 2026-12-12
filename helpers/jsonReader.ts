import * as fs from 'fs';
import * as path from 'path';

/**
 * JSON Reader Helper
 * Reads JSON files (e.g., API request payloads) from the test-data folder
 */

/**
 * Read and parse a JSON file
 * @param jsonFilePath - Path to the JSON file (relative to project root or absolute)
 * @returns Parsed JSON content
 */
export function jsonRead<T = any>(jsonFilePath: string): T {
  console.log('jsonRead called');
  // Resolve the file path relative to the project root
  const absolutePath = path.isAbsolute(jsonFilePath)
    ? jsonFilePath
    : path.join(process.cwd(), jsonFilePath);

  // Read and parse the JSON file
  const content = fs.readFileSync(absolutePath, 'utf-8');
  return JSON.parse(content) as T;
}
