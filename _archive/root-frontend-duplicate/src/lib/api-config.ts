import { IDataAdapter, IAuthAdapter } from '@/adapters/types';
import { APIAdapter } from '@/adapters/api-adapter';
import { APIAuthAdapter } from '@/adapters/auth-adapter';

// Frontend uses REST API (Express + MSSQL) only. No Supabase.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

const dataAdapterInstance: IDataAdapter = new APIAdapter(API_BASE_URL);
export const dataAdapter: IDataAdapter = dataAdapterInstance;

const authAdapterInstance: IAuthAdapter = new APIAuthAdapter(API_BASE_URL);
export const authAdapter: IAuthAdapter = authAdapterInstance;

(dataAdapter as APIAdapter).setTokenGetter(() =>
  (authAdapter as APIAuthAdapter).getValidAccessToken()
);

export const isApiMode = true;
