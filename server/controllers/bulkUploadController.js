// server/controllers/bulkUploadController.js
import prisma from '../prisma.js';
import { parse } from 'csv-parse/sync';
import bcrypt from 'bcrypt';

// Mirror of your Prisma Role enum
const VALID_ROLES = ['Admin', 'Coach', 'Parent', 'Wrestler', 'Staff', 'Volunteer', 'SuperAdmin', 'Referee'];

export async function uploadWrestlers(req, res) {
  const allowed = ['Staff', 'Admin', 'SuperAdmin', 'Referee'];
  if (!req.user || !Array.isArray(req.user.roles) || !req.user.roles.some(r => allowed.includes(r))) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const csv = req.file.buffer.toString('utf-8');
    const records = parse(csv, { columns: true, skip_empty_lines: true, trim: true });

    const successes = [];
    const failures = [];

    for (const rec of records) {
      try {
        const hashed = await bcrypt.hash(rec.password, 10);
        const fullName = rec.full_name || `${rec.first_name} ${rec.last_name}`;
        const role = VALID_ROLES.includes(rec.role) ? rec.role : 'Wrestler';

        const user = await prisma.user.create({
          data: {
            username: rec.username || rec.email.split('@')[0],
            first_name: rec.first_name,
            last_name: rec.last_name,
            full_name: fullName,
            email: rec.email,
            password: hashed,
            roles: [role],
            sex: rec.sex || undefined,
            weight_class: rec.weight_class || undefined,
            division: rec.division || undefined,
            school: rec.school_id ? { connect: { id: parseInt(rec.school_id, 10) } } : undefined,
            is_test: rec.is_test?.toLowerCase() === 'true'
          }
        });

        successes.push(user);
      } catch (err) {
        failures.push({ record: rec, error: err.message });
      }
    }

    return res.status(201).json({
      message: 'Bulk upload complete',
      successes,
      failures
    });
  } catch (err) {
    console.error('Bulk upload error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

export async function uploadCoaches(req, res) {
  const allowed = ['Staff', 'Admin', 'SuperAdmin'];
  if (!req.user || !Array.isArray(req.user.roles) || !req.user.roles.some(r => allowed.includes(r))) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const csv = req.file.buffer.toString('utf-8');
    const records = parse(csv, { columns: true, skip_empty_lines: true, trim: true });

    const successes = [];
    const failures = [];

    for (const rec of records) {
      try {
        const hashed = await bcrypt.hash(rec.password, 10);
        const fullName = rec.full_name || `${rec.first_name} ${rec.last_name}`;

        const coach = await prisma.user.create({
          data: {
            username: rec.username || rec.email.split('@')[0],
            first_name: rec.first_name,
            last_name: rec.last_name,
            full_name: fullName,
            email: rec.email,
            password: hashed,
            roles: ['Coach'],
            phone_number: rec.phone_number || undefined,
            is_test: rec.is_test?.toLowerCase() === 'true'
          }
        });

        successes.push(coach);
      } catch (err) {
        failures.push({ record: rec, error: err.message });
      }
    }

    return res.status(201).json({
      message: 'Bulk coach upload complete',
      successes,
      failures
    });
  } catch (err) {
    console.error('Bulk coach upload error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

export async function uploadTeams(req, res) {
  const allowed = ['Staff', 'Admin', 'SuperAdmin'];
  if (!req.user || !Array.isArray(req.user.roles) || !req.user.roles.some(r => allowed.includes(r))) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const csv = req.file.buffer.toString('utf-8');
    const records = parse(csv, { columns: true, skip_empty_lines: true, trim: true });

    const successes = [];
    const failures = [];

    for (const rec of records) {
      try {
        const team = await prisma.teamClub.create({
          data: {
            name: rec.name,
            school: rec.school_id ? { connect: { id: parseInt(rec.school_id, 10) } } : undefined,
            is_test: rec.is_test?.toLowerCase() === 'true'
          }
        });

        successes.push(team);
      } catch (err) {
        failures.push({ record: rec, error: err.message });
      }
    }

    return res.status(201).json({
      message: 'Bulk team upload complete',
      successes,
      failures
    });
  } catch (err) {
    console.error('Bulk team upload error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}
