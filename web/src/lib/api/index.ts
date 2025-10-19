// File: web/src/lib/api/index.ts

export * from './client';
export * from './auth'; // Only if you have exportable items in auth/index.ts
export * from './users';
export * from './wrestler';
export * from './matches';
//export * from './notification';
export * from './parents';

// Tournament & Admin-specific API folders
export * from './tournament/tournaments';
export * from './admin/admin';

export * from './team';
export * from './bracket';
export * from './coach';
export * from './bulkUpload';
