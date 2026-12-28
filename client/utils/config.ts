const DEFAULT_API_URL = "http://localhost:8080";

// EXPO_PUBLIC_* vars are inlined into the JS bundle at build/start time by
// Metro, read straight from .env — no need to round-trip through app.json's
// "extra" field (which used to hold a second, easily-stale copy of these).
export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL,
  environment: process.env.EXPO_PUBLIC_ENV || "development",
};

// Sample data from mocks/ instead of the API, so the app can be used without a
// backend. __DEV__ is false in every build, so it can never reach production.
export const USE_MOCKS = __DEV__ && config.environment === "development";

// Shortcuts
export const getApiUrl = (): string => config.apiUrl;
export const getEnvironment = (): string => config.environment;
