// server/services/notificationService.js

import admin from 'firebase-admin';
import webpush from 'web-push';
import nodemailer from 'nodemailer';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

// --- Firebase Service Account Loading ---
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
  ? path.resolve(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
  : path.join(path.dirname(new URL(import.meta.url).pathname), '../config/firebaseServiceAccount.json');

let serviceAccount;
try {
  serviceAccount = require(serviceAccountPath);
} catch (err) {
  console.warn(
    `⚠️ Could not load Firebase service account at ${serviceAccountPath}. FCM notifications disabled.`
  );
}

// --- Firebase Admin SDK Initialization ---
if (serviceAccount && !admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// --- Web Push Configuration ---
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.WEB_PUSH_EMAIL) {
  try {
    webpush.setVapidDetails(
      `mailto:${process.env.WEB_PUSH_EMAIL}`,
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
  } catch (err) {
    console.warn('⚠️ Skipping web-push init due to invalid VAPID keys:', err.message);
  }
} else {
  console.warn('⚠️ Skipping web-push init: VAPID_PUBLIC_KEY and/or VAPID_PRIVATE_KEY not set.');
}

// --- Nodemailer Transporter Setup ---
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

// --- Email Sending Helper ---
async function sendEmailNotification(to, subject, text) {
  const mailOptions = {
    from: process.env.SMTP_FROM,
    to,
    subject,
    text,
  };
  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.response);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

/**
 * Send a notification via FCM, Web Push, or Email based on user preference.
 * Tries the user's preference; falls back to email if unavailable.
 */
export async function sendNotification(user, payload) {
  try {
    // Firebase Cloud Messaging (FCM)
    if (
      user.notificationPreference === 'fcm' &&
      user.deviceToken &&
      admin.apps && admin.apps.length
    ) {
      const message = {
        token: user.deviceToken,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data || {},
      };
      const response = await admin.messaging().send(message);
      console.log('FCM notification sent:', response);
      return { channel: 'fcm', response };
    }
    // Web Push
    else if (user.notificationPreference === 'webPush' && user.webPushSubscription) {
      const subscription =
        typeof user.webPushSubscription === 'string'
          ? JSON.parse(user.webPushSubscription)
          : user.webPushSubscription;
      const pushResponse = await webpush.sendNotification(subscription, JSON.stringify(payload));
      console.log('Web push notification sent:', pushResponse);
      return { channel: 'webPush', response: pushResponse };
    }
    // Email (fallback/default)
    else if (user.email) {
      const emailResponse = await sendEmailNotification(user.email, payload.title, payload.body);
      return { channel: 'email', response: emailResponse };
    } else {
      throw new Error('No valid notification channel or email available for user.');
    }
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error;
  }
}

/**
 * Notify multiple followers and collect status results.
 */
export async function notifyFollowers(followers, payload) {
  const results = [];
  for (const follower of followers) {
    try {
      const result = await sendNotification(follower, payload);
      results.push({ followerId: follower.id, status: 'success', result });
    } catch (error) {
      results.push({ followerId: follower.id, status: 'failed', error: error.message });
    }
  }
  return results;
}
