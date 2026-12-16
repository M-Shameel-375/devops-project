/**
 * The client-side API toolkit, in one import:
 * - `createApiFetch` makes a JSON caller (see lib/api/api-fetch.ts)
 * - `useApiData` loads, caches and updates a page's data (see lib/api/use-api-data.ts)
 * - the store helpers prefetch or forget cached data (see lib/api/data-store.ts)
 */
export { createApiFetch } from "./api/api-fetch";
export { clearData, forgetCached, prefetchData, setDataOwner } from "./api/data-store";
export { errorMessage, refreshData, useApiData, type MutateOptions } from "./api/use-api-data";
