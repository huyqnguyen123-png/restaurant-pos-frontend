import axios from 'axios';
import { getStoredBackendHost, getStoredApiKey, buildBaseUrl } from '../utils/backendConfig';

export const apiClient = axios.create({
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Called once when the app starts, so every screen's first API call already
// uses whatever backend address was last saved in Settings.
export async function initApiClient(): Promise<void> {
  const host = await getStoredBackendHost();
  apiClient.defaults.baseURL = buildBaseUrl(host);
  setApiClientKey(await getStoredApiKey());
}

// Sends the API key with every request from now on (or stops sending it
// when the key is cleared).
export function setApiClientKey(key: string): void {
  if (key) {
    apiClient.defaults.headers.common['X-API-Key'] = key;
  } else {
    delete apiClient.defaults.headers.common['X-API-Key'];
  }
}

// Called immediately after the user saves a new address in Settings,
// so subsequent calls use it without needing to restart the app.
export function setApiClientHost(host: string): void {
  apiClient.defaults.baseURL = buildBaseUrl(host);
}