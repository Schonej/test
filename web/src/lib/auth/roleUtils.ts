// File: web/src/lib/auth/roleUtils.ts
import { Roles, RoleType } from '@/constants/enums';
import type { User } from '@/types/User';

/**
 * Check if a user is an Admin or SuperAdmin.
 */
export function isAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  return user.roles.includes(Roles.Admin) || user.roles.includes(Roles.SuperAdmin);
}

/**
 * Check if a user has permission to control matches (Admin/SuperAdmin only for now).
 */
export function hasMatchControl(user: User | null | undefined): boolean {
  return isAdmin(user);
}

/**
 * Utility: Check if user has a specific role
 */
export function hasRole(user: User | null | undefined, role: RoleType): boolean {
  if (!user) return false;
  return user.roles.includes(role);
}

/**
 * Utility: Check if a user has any of the given roles.
 */
export function hasAnyRole(user: User | null | undefined, roles: RoleType[]): boolean {
  if (!user) return false;
  return roles.some(r => user.roles.includes(r));
}

export function getUserRole(user: User | null | undefined): RoleType | null {
  if (!user) return null;
  if (user.roles.includes(Roles.Admin)) return Roles.Admin;
  if (user.roles.includes(Roles.Coach)) return Roles.Coach;
  if (user.roles.includes(Roles.Wrestler)) return Roles.Wrestler;
  return null;
}
