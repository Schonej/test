// File: server/controllers/consentController.js

import prisma from '../prisma.js';
import {
  sendMediaConsentRequestEmail,
  sendMedicalConsentRequestEmail,
  sendLiabilityConsentRequestEmail,
  sendThankYouForConsentEmail
} from '../lib/email.js';
import { logConsentEvent } from '../lib/logService.js';

/**
 * Request a consent signature (Media, Medical, Liability).
 * Sends an email to the parent/user and creates the pending record.
 */
export async function requestConsent(req, res) {
  // Expected: { type, tournamentId, userId, parentId, parentEmail, athleteName, parentName }
  const { type, tournamentId, userId, parentId, parentEmail, athleteName, parentName } = req.body;

  try {
    // Create a pending consent record
    let consent, consentUrl;
    if (type === 'media') {
      consent = await prisma.mediaConsent.create({
        data: { tournamentId, userId, parentId, consentGiven: false }
      });
      consentUrl = `${process.env.FRONTEND_URL}/consent/media/${consent.id}`;
      await sendMediaConsentRequestEmail(parentEmail, parentName, athleteName, consentUrl, ''); // Add tournament name if needed
    } else if (type === 'medical') {
      consent = await prisma.medicalConsent.create({
        data: { tournamentId, userId, parentId, consentGiven: false }
      });
      consentUrl = `${process.env.FRONTEND_URL}/consent/medical/${consent.id}`;
      await sendMedicalConsentRequestEmail(parentEmail, parentName, athleteName, consentUrl, '');
    } else if (type === 'liability') {
      consent = await prisma.liabilityConsent.create({
        data: { tournamentId, parentId, consentGiven: false }
      });
      consentUrl = `${process.env.FRONTEND_URL}/consent/liability/${consent.id}`;
      await sendLiabilityConsentRequestEmail(parentEmail, parentName, athleteName, consentUrl, '');
    } else {
      return res.status(400).json({ error: 'Invalid consent type' });
    }

    await logConsentEvent({
      actorId: parentId,
      consentType: consent.__typename || consentTypeForLog(type),
      consentId: consent.id,
      type: 'CONSENT_REQUESTED',
      message: `${type[0].toUpperCase() + type.slice(1)} consent requested for athlete ${athleteName}`,
      metadata: { tournamentId, userId }
    });

    return res.json({ message: 'Consent request sent', consentId: consent.id });
  } catch (err) {
    console.error('Consent request error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

/**
 * Complete (sign) a consent.
 * Marks consent as given, logs, and emails a thank you/confirmation.
 */
export async function signConsent(req, res) {
  // Expected: { type, consentId, signerId }
  const { type, consentId, signerId } = req.body;

  try {
    let updated, consentModel, userEmail, userName;
    if (type === 'media') {
      consentModel = prisma.mediaConsent;
    } else if (type === 'medical') {
      consentModel = prisma.medicalConsent;
    } else if (type === 'liability') {
      consentModel = prisma.liabilityConsent;
    } else {
      return res.status(400).json({ error: 'Invalid consent type' });
    }

    // Update consent as signed
    updated = await consentModel.update({
      where: { id: consentId },
      data: { consentGiven: true, timestamp: new Date() },
      include: { parent: true, athlete: true }
    });

    // Get email + name for thank you
    if (updated.parent) {
      userEmail = updated.parent.email;
      userName = updated.parent.first_name;
    } else if (updated.athlete) {
      userEmail = updated.athlete.email;
      userName = updated.athlete.first_name;
    } else {
      userEmail = undefined;
    }

    if (userEmail) {
      await sendThankYouForConsentEmail(userEmail, userName, type);
    }

    await logConsentEvent({
      actorId: signerId,
      consentType: consentTypeForLog(type),
      consentId: updated.id,
      type: 'CONSENT_GIVEN',
      message: `${type[0].toUpperCase() + type.slice(1)} consent given for user/tournament`,
      metadata: { consentId }
    });

    return res.json({ message: 'Consent signed and logged' });
  } catch (err) {
    console.error('Sign consent error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

/**
 * Optional: Fetch consent status for a user/tournament (for dashboard display)
 */
export async function getConsentStatus(req, res) {
  // Expected: { userId, tournamentId }
  const { userId, tournamentId } = req.query;
  try {
    const media = await prisma.mediaConsent.findFirst({ where: { userId, tournamentId } });
    const medical = await prisma.medicalConsent.findFirst({ where: { userId, tournamentId } });
    const liability = await prisma.liabilityConsent.findFirst({ where: { parentId: userId, tournamentId } }); // Usually parent

    return res.json({
      media: media ? media.consentGiven : false,
      medical: medical ? medical.consentGiven : false,
      liability: liability ? liability.consentGiven : false
    });
  } catch (err) {
    console.error('Get consent status error:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

/**
 * Helper: Map type to log targetType string
 */
function consentTypeForLog(type) {
  if (type === 'media') return 'MediaConsent';
  if (type === 'medical') return 'MedicalConsent';
  if (type === 'liability') return 'LiabilityConsent';
  return 'Consent';
}

/**
 * Helper: Thank you email
 */
export async function sendThankYouForConsentEmail(to, name, type) {
  const capitalType = type[0].toUpperCase() + type.slice(1);
  const subject = `Thank you for completing your ${capitalType} Consent`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Consent Completed</h2>
      <p>Hi${name ? ' ' + name : ''},</p>
      <p>Thank you for completing your ${capitalType} Consent for Smart Wrestler. You're now cleared for participation in tournaments.</p>
      <p style="font-size:13px;color:#888;margin-top:18px;">You can always review or update your consents in your Smart Wrestler dashboard.</p>
    </div>
  `;
  // Use the shared email sender
  await sendMail({ to, subject, html });
}

