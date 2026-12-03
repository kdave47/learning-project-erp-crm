import { APIRequestContext, APIResponse } from '@playwright/test';
import fs from 'fs';
import { STORAGE_STATE } from '../../playwright.config';

interface StorageOrigin {
  localStorage?: Array<{ name: string; value: string }>;
}

interface StorageStateFile {
  origins?: StorageOrigin[];
}

export class ApiClient {
  private readonly apiBaseUrl: string;

  constructor(private readonly request: APIRequestContext) {
    this.apiBaseUrl = process.env.API_URL || 'http://localhost:8888';
  }

  private getAuthToken(): string | undefined {
    if (!fs.existsSync(STORAGE_STATE)) {
      return undefined;
    }
    const raw = fs.readFileSync(STORAGE_STATE, 'utf-8');
    const state = JSON.parse(raw) as StorageStateFile;
    for (const origin of state.origins ?? []) {
      const authEntry = origin.localStorage?.find((item) => item.name === 'auth');
      if (authEntry) {
        const parsed = JSON.parse(authEntry.value);
        return parsed?.current?.token;
      }
    }
    return undefined;
  }

  private getHeaders(): Record<string, string> {
    const token = this.getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async get(endpoint: string): Promise<APIResponse> {
    return this.request.get(`${this.apiBaseUrl}${endpoint}`, {
      headers: this.getHeaders(),
    });
  }

  async post(endpoint: string, data: unknown): Promise<APIResponse> {
    return this.request.post(`${this.apiBaseUrl}${endpoint}`, {
      headers: this.getHeaders(),
      data,
    });
  }

  async patch(endpoint: string, data: unknown): Promise<APIResponse> {
    return this.request.patch(`${this.apiBaseUrl}${endpoint}`, {
      headers: this.getHeaders(),
      data,
    });
  }

  async delete(endpoint: string): Promise<APIResponse> {
    return this.request.delete(`${this.apiBaseUrl}${endpoint}`, {
      headers: this.getHeaders(),
    });
  }

  async listClients(params = ''): Promise<APIResponse> {
    return this.get(`/api/client/list${params}`);
  }

  async readClient(id: string): Promise<APIResponse> {
    return this.get(`/api/client/read/${id}`);
  }

  async createClient(payload: {
    name: string;
    country?: string;
    address?: string;
    phone?: string;
    email?: string;
  }): Promise<APIResponse> {
    return this.post('/api/client/create', payload);
  }

  async deleteClient(id: string): Promise<APIResponse> {
    return this.delete(`/api/client/delete/${id}`);
  }

  async listInvoices(params = ''): Promise<APIResponse> {
    return this.get(`/api/invoice/list${params}`);
  }

  async listPayments(params = ''): Promise<APIResponse> {
    return this.get(`/api/payment/list${params}`);
  }
}
