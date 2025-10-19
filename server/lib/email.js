// File: server/lib/email.js

import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// 1. Universal send utility
export async function sendMail({ to, subject, html }) {
  return transporter.sendMail({
    from: '"Smart Wrestler Team" <smartwrestler.team@gmail.com>',
    to,
    subject,
    html,
  });
}

// 2. Verification Email (all roles and COPPA support)
export async function sendVerificationEmail(
  to,
  token,
  opts = {} // supports: recipientName, childEmail, childName, parentHasAccount
) {
  const frontendUrl = process.env.FRONTEND_URL || 'https://smartwrestlingtracker.com';

  // Under-13: parent approval required
  if (opts.childEmail && opts.childName) {
    const approveUrl = `${frontendUrl}/parent-approve?token=${token}`;
    const subject = 'Action Required: Parental Approval for Smart Wrestler Signup';
    const html = `
      <div style="font-family:sans-serif;max-width:420px;margin:auto;">
        <h2 style="color:#1a58a6;">Smart Wrestler Parental Consent Request</h2>
        <p>
          Hello${opts.recipientName ? ' ' + opts.recipientName : ''},
        </p>
        <p>
          Your child, <b>${opts.childName}</b> (${opts.childEmail}), has requested to create a Smart Wrestler account.<br>
          As required by federal law (COPPA), your approval is necessary before their account can be created.
        </p>
        <div style="margin:24px 0 10px 0;">
          <a href="${approveUrl}" style="display:inline-block;padding:12px 32px;background:#005bdb;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;margin-bottom:10px;">
            Approve Child Account
          </a>
        </div>
        <div style="margin-bottom:20px;">
          <a href="${approveUrl}" style="display:inline-block;padding:10px 26px;background:#ea3636;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold;font-size:15px;">
            Not My Child? Reject Signup
          </a>
        </div>
        <p>
          ${opts.parentHasAccount
            ? "If you already have a Smart Wrestler parent account, please sign in when prompted. If not, you'll be able to create your account during the approval process."
            : "If you do not have a Smart Wrestler parent account, you'll be able to create one as part of this approval process."}
        </p>
        <p style="font-size:13px;color:#888;margin-top:18px;">
          If you did not expect this request, or do not wish to approve, you can safely click <b>Not My Child? Reject Signup</b>, or ignore this email.
        </p>
      </div>
    `;
    return sendMail({ to, subject, html });
  }

  // Standard user (13+) - regular verification
  const verificationUrl = `${frontendUrl}/verify-email?token=${token}`;
  const subject = 'Confirm Your Smart Wrestler Account';
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Welcome to Smart Wrestler!</h2>
      <p>Hi${opts.recipientName ? ' ' + opts.recipientName : ''},</p>
      <p>Thank you for signing up! Please confirm your email address by clicking the button below.</p>
      <a href="${verificationUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Verify Email</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">If you did not create a Smart Wrestler account, please ignore this email.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}


// 3. Password Reset Email (all roles)
export async function sendPasswordResetEmail(to, resetUrl, recipientName = "") {
  const subject = 'Smart Wrestler Password Reset Request';
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Password Reset Requested</h2>
      <p>Hi${recipientName ? ' ' + recipientName : ''},</p>
      <p>We received a request to reset your password. Click the link below to set a new password:</p>
      <a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Reset Password</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 4. Media Consent Request (for parents)
export async function sendMediaConsentRequestEmail(to, parentName, athleteName, consentUrl, tournamentName) {
  const subject = `Media Release Consent Needed for ${athleteName} – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Action Required: Media Consent</h2>
      <p>Dear ${parentName},</p>
      <p>Your athlete <strong>${athleteName}</strong> is registered for <strong>${tournamentName}</strong>.</p>
      <p>To comply with event policy, please review and sign the media release consent form:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Review & Sign Consent</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">This allows Smart Wrestler and tournament organizers to share photos/videos. Your privacy is important—no content will be shared without permission.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 5. Media Consent (athlete 13+)
export async function sendMediaConsentRequestEmailAthlete(to, athleteName, consentUrl, tournamentName) {
  const subject = `Media Release Consent Needed – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Media Consent Needed</h2>
      <p>Hi ${athleteName},</p>
      <p>To complete your registration for <strong>${tournamentName}</strong>, please review and sign the media release consent form:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Review & Sign Consent</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">This allows Smart Wrestler and event organizers to share photos/videos. Your privacy is important—nothing will be shared without permission.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 6. Medical Consent (for parents)
export async function sendMedicalConsentRequestEmail(to, parentName, athleteName, consentUrl, tournamentName) {
  const subject = `Medical Release Consent Needed for ${athleteName} – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Action Required: Medical Consent</h2>
      <p>Dear ${parentName},</p>
      <p>To complete ${athleteName}'s registration for <strong>${tournamentName}</strong>, we require a signed medical waiver. Please review and consent below:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Review & Sign Waiver</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">If you have questions about the waiver, reply to this email or contact your tournament director.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 7. Medical Consent (athlete 13+)
export async function sendMedicalConsentRequestEmailAthlete(to, athleteName, consentUrl, tournamentName) {
  const subject = `Medical Waiver Needed – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Medical Waiver Required</h2>
      <p>Hi ${athleteName},</p>
      <p>Before you can compete at <strong>${tournamentName}</strong>, you must sign the medical waiver. Click below to review and sign:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Sign Medical Waiver</a>
      <p style="font-size:13px;color:#888;">Questions? Contact your tournament director.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 8. Liability Consent (for parents)
export async function sendLiabilityConsentRequestEmail(to, parentName, athleteName, consentUrl, tournamentName) {
  const subject = `Liability Waiver Consent Needed for ${athleteName} – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Action Required: Liability Waiver</h2>
      <p>Dear ${parentName},</p>
      <p>Before <strong>${athleteName}</strong> can participate in <strong>${tournamentName}</strong>, a parent/guardian must sign the liability waiver:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Review & Sign Waiver</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">If you do not sign, your athlete will not be able to compete.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 9. Liability Consent (athlete 13+)
export async function sendLiabilityConsentRequestEmailAthlete(to, athleteName, consentUrl, tournamentName) {
  const subject = `Liability Waiver Needed – ${tournamentName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Liability Waiver Required</h2>
      <p>Hi ${athleteName},</p>
      <p>Before participating in <strong>${tournamentName}</strong>, please sign the liability waiver:</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Sign Liability Waiver</a>
      <p style="font-size:13px;color:#888;">Your registration isn’t complete until this waiver is signed.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 10. Thank-You for Consent (any role)
export async function sendThankYouForConsentEmail(to, recipientName, consentType, tournamentName = "") {
  const capitalType = consentType[0].toUpperCase() + consentType.slice(1);
  const subject = `Thank You for Signing Your ${capitalType} Consent${tournamentName ? ' – ' + tournamentName : ''}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Consent Received</h2>
      <p>Hi${recipientName ? ' ' + recipientName : ''},</p>
      <p>Thank you for signing your ${capitalType} Consent${tournamentName ? ` for ${tournamentName}` : ''}.</p>
      <p style="margin-top:16px;font-size:15px;">
        <strong>Please note:</strong> All required consents (Media, Medical, Liability) must be completed before you can participate.
        You can review and complete any outstanding consents in your Smart Wrestler dashboard.
      </p>
      <p style="font-size:13px;color:#888;margin-top:18px;">Questions? Reply to this email or contact your tournament director.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 11. Parent Verification for Under-13 Users
export async function sendParentVerificationEmail(to, parentName, childName, verifyUrl) {
  const subject = `Parental Verification Needed for ${childName}'s Smart Wrestler Account`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Action Required: Parent Consent</h2>
      <p>Dear ${parentName},</p>
      <p>${childName} has requested to join Smart Wrestler. As required by COPPA, we need your consent to complete registration.</p>
      <a href="${verifyUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Verify & Consent</a>
      <p style="font-size:13px;color:#888;margin-top:18px;">If you did not initiate this, please contact support or ignore this email.</p>
    </div>
  `;
  return sendMail({ to, subject, html });
}

// 12. Parent-Child Account Creation Confirmation
export async function sendParentChildCreatedEmail(parentEmail, parentName, childName) {
  const subject = `Confirmation: Athlete Account Created for ${childName}`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Athlete Account Created</h2>
      <p>Dear ${parentName},</p>
      <p>You’ve successfully created a Smart Wrestler account for <strong>${childName}</strong>.</p>
      <p>As a parent/guardian, you may be required to provide consent for participation in tournaments, media, or medical releases as needed.</p>
      <p style="font-size:13px;color:#888;">You’re in control—look out for consent requests in your email as your athlete participates.</p>
    </div>
  `;
  return sendMail({ to: parentEmail, subject, html });
}

// 13. Parent Consent Request for Under-13 Users
export async function sendParentConsentRequest(parentEmail, childName, consentUrl) {
  const subject = `Parental Approval Needed for ${childName}'s Smart Wrestler Account`;
  const html = `
    <div style="font-family:sans-serif;max-width:420px;margin:auto;">
      <h2 style="color:#1a58a6;">Action Required: Parental Consent</h2>
      <p>Dear Parent/Guardian,</p>
      <p>Your child <strong>${childName}</strong> is requesting to join Smart Wrestler. Federal law requires your consent for children under 13 to use this service.</p>
      <a href="${consentUrl}" style="display:inline-block;padding:10px 20px;background:#1a58a6;color:#fff;border-radius:5px;text-decoration:none;font-weight:bold;">Review & Approve Registration</a>
      <p style="font-size:13px;color:#888;">If you did not initiate this, please ignore this email or contact support.</p>
    </div>
  `;
  return sendMail({ to: parentEmail, subject, html });
}
