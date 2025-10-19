// File: server/lib/logService.js
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * Create a generic system log entry.
 * Only the fields you pass in will be set; others default to null.
 */
export async function logEvent({
  actorId = null,
  userId = null,
  followerId = null,
  schoolId = null,
  teamClubId = null,
  tournamentId = null,
  matchId = null,
  weighInId = null,
  notificationId = null,
  roleAssignmentId = null,
  tournamentRegistrationId = null,
  paymentId = null,
  subscriptionId = null,
  type,             // e.g. "USER_CREATED", "MATCH_STARTED", etc.
  message,          // free-form description
  targetType = null,// e.g. "User", "Match", "Tournament"
  targetId = null,  // numeric ID of that entity
  metadata = null,  // optional JSON blob
}) {
  return prisma.systemLog.create({
    data: {
      type,
      message,
      targetType,
      targetId,
      metadata,
      actorId,
      userId,
      followerId,
      schoolId,
      teamClubId,
      tournamentId,
      matchId,
      weighInId,
      notificationId,
      roleAssignmentId,
      tournamentRegistrationId,
      paymentId,
      subscriptionId,
    },
  });
}

/**
 * Convenience wrappers for common entities.
 * These call logEvent with sensible defaults for targetType/targetId.
 */

export function logUserEvent({ actorId, userId, type, message, metadata = null }) {
  return logEvent({
    actorId,
    userId,
    type,
    message,
    targetType: "User",
    targetId: userId,
    metadata,
  });
}

export function logTournamentEvent({ actorId, tournamentId, type, message, metadata = null }) {
  return logEvent({
    actorId,
    tournamentId,
    type,
    message,
    targetType: "Tournament",
    targetId: tournamentId,
    metadata,
  });
}

export function logMatchEvent({ actorId, matchId, type, message, metadata = null }) {
  return logEvent({
    actorId,
    matchId,
    type,
    message,
    targetType: "Match",
    targetId: matchId,
    metadata,
  });
}

export function logPaymentEvent({ actorId, paymentId, type, message, metadata = null }) {
  return logEvent({
    actorId,
    paymentId,
    type,
    message,
    targetType: "Payment",
    targetId: paymentId,
    metadata,
  });
}

// You can add more wrappers similarly for registrations, subscriptions, weigh-ins, etc.
export function logRegistrationEvent({
    actorId,
    tournamentRegistrationId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      tournamentRegistrationId,
      type,
      message,
      targetType: "TournamentRegistration",
      targetId: tournamentRegistrationId,
      metadata,
    });
  }
  
  export function logSubscriptionEvent({
    actorId,
    subscriptionId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      subscriptionId,
      type,
      message,
      targetType: "Subscription",
      targetId: subscriptionId,
      metadata,
    });
  }
  
  export function logWeighInEvent({
    actorId,
    weighInId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      weighInId,
      type,
      message,
      targetType: "WeighIn",
      targetId: weighInId,
      metadata,
    });
  }
  
  export function logRoleAssignmentEvent({
    actorId,
    roleAssignmentId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      roleAssignmentId,
      type,
      message,
      targetType: "RoleAssignment",
      targetId: roleAssignmentId,
      metadata,
    });
  }
  
  export function logNotificationEvent({
    actorId,
    notificationId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      notificationId,
      type,
      message,
      targetType: "Notification",
      targetId: notificationId,
      metadata,
    });
  }
  
  export function logTeamEvent({
    actorId,
    teamClubId,
    type,
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      teamClubId,
      type,
      message,
      targetType: "TeamClub",
      targetId: teamClubId,
      metadata,
    });
  }
  
  // Log a consent event (media, medical, liability)
  export function logConsentEvent({
    actorId,
    consentType,    // "MediaConsent", "MedicalConsent", "LiabilityConsent"
    consentId,
    type,           // e.g. "CONSENT_GIVEN", "CONSENT_REQUESTED"
    message,
    metadata = null,
  }) {
    return logEvent({
      actorId,
      type,
      message,
      targetType: consentType,
      targetId: consentId,
      metadata,
    });
  }
