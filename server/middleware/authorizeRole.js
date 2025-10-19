// server/middleware/authorizeRole.js
export function authorizeRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user || !Array.isArray(req.user.roles)) {
      return res.status(401).json({ error: 'User roles missing or malformed' });
    }
    const hasAccess = req.user.roles.some(role => allowedRoles.includes(role));
    if (!hasAccess) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}
