// server/lib/auth/roleUtils.js

/**
 * Helpers for checking a user’s roles/jwt payload
 */

// Normalize a role string to lowercase
export const normalizeRole = (role) => String(role).toLowerCase();

// Extract roles from the user object (handles string[] or objects with .roles)
export const extractRoles = (user) => {
  if (Array.isArray(user.roles)) {
    return user.roles.map((r) =>
      typeof r === 'string' ? normalizeRole(r) : normalizeRole(r.roles)
    );
  }
  // Fallback to single user.role
  return user.role ? [normalizeRole(user.role)] : [];
};

// Check case-insensitive role
export const hasRole = (user, roleName) => {
  const roles = extractRoles(user);
  return roles.includes(normalizeRole(roleName));
};

// Admin or SuperAdmin roles
export const isAdmin = (user) =>
  hasRole(user, 'admin') || hasRole(user, 'superadmin');

// Staff/Volunteer/Coach roles
export const isWorker = (user, tournamentId) =>
  hasRole(user, 'staff') ||
  hasRole(user, 'volunteer') ||
  hasRole(user, 'coach');

// Whether a user can control matches in a tournament
export const hasMatchControl = (user, tournamentId) =>
  isAdmin(user) || isWorker(user, tournamentId);
