// File: web/src/lib/api/admin/logs.ts
import { authorizedFetch } from '@/lib/api';

export interface SystemLog {
  id: number;
  message: string;
  createdAt: string;
  user?: {
    id: number;
    full_name: string;
  };
  tournament?: {
    id: number;
    name: string;
  };
}

export async function getSystemLogs(): Promise<SystemLog[]> {
  return authorizedFetch('/admin/logs');
}
