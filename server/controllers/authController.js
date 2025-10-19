
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { sendVerificationEmail } from '../lib/email.js'; 

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset a user's password
 *     tags: [Auth]
 */
export async function resetPassword(req, res) {
  const { email, newPassword } = req.body;
  if (!email || !newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: 'Email and a password ≥8 chars are required' });
  }

  try {
    const hash = await bcrypt.hash(newPassword, 10);
    const updated = await prisma.user.update({
      where: { email },
      data: { password: hash }
    });

    return res.json({ message: `Password reset for ${updated.email}` });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

/**
 * GET /api/auth/parent-approval-info?token=...
 * Returns info about the pending child signup so the parent can approve/reject.
 */
export async function getParentApprovalInfo(req, res) {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid approval token.' });
    }

    const signup = await prisma.signupRequest.findUnique({ where: { token } });
    if (!signup || !signup.parentEmail) {
      return res.status(404).json({ error: 'Approval request not found or expired.' });
    }

    if (signup.expiresAt && new Date(signup.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'Approval link has expired.' });
    }

    const childData = signup.data || {};
    return res.json({
      child: {
        first_name: childData.first_name || '',
        last_name: childData.last_name || '',
        sex: childData.sex || '',
        email: signup.email,
        date_of_birth: signup.dateOfBirth,
      },
      parentEmail: signup.parentEmail,
    });
  } catch (err) {
    console.error('Error in getParentApprovalInfo:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}


/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user (with COPPA under-13 support)
 *     tags: [Auth]
 */
export async function registerUser(req, res) {
  const {
    username,
    first_name,
    last_name,
    email,
    password,
    sex,
    roles,
    date_of_birth,
    parentEmail,
  } = req.body;

  // Validate required fields
  if (
    !username ||
    !first_name ||
    !last_name ||
    !email ||
    !password ||
    !roles ||
    !date_of_birth
  ) {
    return res.status(400).json({ error: 'All fields are required except parentEmail.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  // Validate DOB and calculate age
  let age = null;
  let dobObj = null;
  try {
    dobObj = new Date(date_of_birth);
    if (isNaN(dobObj.getTime())) throw new Error('Invalid date_of_birth');
    const today = new Date();
    age = today.getFullYear() - dobObj.getFullYear();
    const m = today.getMonth() - dobObj.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dobObj.getDate())) age--;
  } catch (err) {
    return res.status(400).json({ error: 'Invalid date_of_birth format.' });
  }

  // Under-13 requires parentEmail
  if (age < 13 && !parentEmail) {
    return res.status(400).json({ error: 'Parent email is required for users under 13.' });
  }

  try {
    // Check if user or signup already exists
    const [existingUser, existingSignup] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.signupRequest.findUnique({ where: { email } }),
    ]);
    if (existingUser) return res.status(400).json({ error: 'User with that email already exists.' });
    if (existingSignup) return res.status(400).json({ error: 'Signup already pending. Check your email.' });

    // For parent approval, check if parent already has an account
    let parentUser = null;
    if (age < 13 && parentEmail) {
      parentUser = await prisma.user.findFirst({
        where: {
          email: parentEmail,
          roles: { has: 'Parent' }
        }
      });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Generate unique token
    const token = crypto.randomBytes(32).toString('hex');

    // Create SignupRequest row
    await prisma.signupRequest.create({
      data: {
        email,
        password: hashed,
        role: roles?.[0] || 'Wrestler',
        dateOfBirth: dobObj,
        data: {
          username,
          first_name,
          last_name,
          sex,
        },
        token,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hours
        parentEmail: parentEmail || null,
      }
    });

    // Send verification email to parent (if under 13), or to user otherwise
    if (age < 13) {
      await sendVerificationEmail(
        parentEmail,
        token,
        {
          childEmail: email,
          childName: `${first_name} ${last_name}`,
          parentHasAccount: !!parentUser
        }
      );
      return res.status(200).json({
        message: 'Signup started. Parent must approve registration. Parent will receive a verification email.',
      });
    } else {
      await sendVerificationEmail(email, token);
      return res.status(200).json({
        message: 'Signup started. Please check your email to verify and complete registration.',
      });
    }
  } catch (err) {
    console.error('Error registering user:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

/**
 * @swagger
 * /api/auth/parent-approve:
 *   post:
 *     summary: Parent approval for under-13 signup
 *     tags: [Auth]
 */
export async function parentApprove(req, res) {
  const { token, action } = req.body; // action: 'approved' | 'rejected'
  const parentUser = req.user || null; // Provided by your auth middleware

  // Get device info
  const ipAddress =
    req.headers['x-forwarded-for']?.split(',')[0] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    null;
  const userAgent = req.headers['user-agent'] || null;

  // 1. Find signupRequest by token
  const signup = await prisma.signupRequest.findUnique({ where: { token } });
  if (!signup) {
    return res.status(404).json({ error: 'Invalid or expired token.' });
  }
  if (!signup.parentEmail) {
    return res.status(400).json({ error: 'This signup does not require parental approval.' });
  }
  // Check if token expired
  if (signup.expiresAt && new Date(signup.expiresAt) < new Date()) {
    return res.status(400).json({ error: 'Approval link has expired.' });
  }

  // 2. Must be logged in as correct parent
  if (!parentUser) {
    return res.status(401).json({ error: 'Parent login required for approval.' });
  }
  if (
    parentUser.email.toLowerCase() !== signup.parentEmail.toLowerCase() ||
    !(parentUser.roles && parentUser.roles.includes('Parent'))
  ) {
    return res.status(403).json({ error: 'You must be logged in as the correct parent account to approve this request.' });
  }

  // 3. Perform action: approve or reject
  let childUser = null;
  let logMessage = '';
  let resultMessage = '';
  if (action === 'approved') {
    // Create child user account
    const { username, first_name, last_name, sex } = signup.data || {};
    childUser = await prisma.user.create({
      data: {
        username,
        first_name,
        last_name,
        email: signup.email,
        password: signup.password, // Already hashed!
        sex,
        roles: [signup.role],
        dateOfBirth: signup.dateOfBirth,
        parentEmail: signup.parentEmail,
        is_verified: true,
      }
    });
    logMessage = 'Parent approved child account';
    resultMessage = 'Account approved. Your child can now log in!';
    // Optionally: send welcome email to child
    await sendWelcomeEmail(signup.email, { first_name, last_name });
  } else if (action === 'rejected') {
    logMessage = 'Parent rejected child account';
    resultMessage = 'Signup request rejected. No account created.';
  } else {
    return res.status(400).json({ error: 'Invalid action. Must be "approved" or "rejected".' });
  }

  // 4. Delete signupRequest (either way, token is one-time-use)
  await prisma.signupRequest.delete({ where: { token } });

  // 5. Log the event for audit trail
  await prisma.systemLog.create({
    data: {
      type:       'parent-approval',
      actorId:    parentUser.id,
      targetType: 'User',
      targetId:   childUser ? childUser.id : null,
      message:    logMessage,
      metadata: {
        ipAddress,
        userAgent,
        action,
        signupToken: token,
        parentEmail: signup.parentEmail,
        childEmail: signup.email,
        childName: signup.data?.first_name + ' ' + signup.data?.last_name,
      }
    }
  });

  return res.status(200).json({
    message: resultMessage,
    ...(childUser && { childUserId: childUser.id }),
  });
}




/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in a user
 *     tags: [Auth]
 */
export async function loginUser(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Please provide email and password' });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        username: true,
        email: true,
        full_name: true,
        weight_class: true,
        password: true,
        roles: true,
        team: {
          select: {
            id: true,
            name: true,
          },
        },
      }
    });

    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, roles: user.roles },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        weight_class: user.weight_class,
        team: user.team,
        roles: user.roles
      }
    });
  } catch (err) {
    console.error('Error logging in:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Log out the current user (invalidate their access token)
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully logged out
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Logged out successfully"
 *       401:
 *         description: Missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "No token provided" 
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Server error"
 */
export async function logoutUser(req, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.slice(7).trim();

  try {
    // Blacklist the token
    await prisma.tokenBlacklist.create({ data: { token } });
    return res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Error blacklisting token:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
