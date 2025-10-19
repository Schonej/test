// web/src/constants/enums.ts

// Role options
export enum Role {
    Admin = "Admin",
    Coach = "Coach",
    Parent = "Parent",
    Wrestler = "Wrestler",
    Staff = "Staff",
    Volunteer = "Volunteer",
    SuperAdmin = "SuperAdmin",
    Referee = "Referee",
  }
  
  // Age divisions
  export enum Division {
    SixU = "SixU",
    EightU = "EightU",
    TenU = "TenU",
    TwelveU = "TwelveU",
    HighSchool = "HighSchool",
    OpenDiv = "OpenDiv",
  }
  
  // Tournament lifecycle
  export enum TournamentStatus {
    DRAFT = "DRAFT",
    UPCOMING = "UPCOMING",
    ONGOING = "ONGOING",
    COMPLETED = "COMPLETED",
    CANCELED = "CANCELED",
  }
  
  // Notifications
  export enum NotificationType {
    REGISTRATION = "REGISTRATION",
    WEIGH_IN = "WEIGH_IN",
    MATCH_START = "MATCH_START",
    MATCH_RESULT = "MATCH_RESULT",
    NEXT_ROUND = "NEXT_ROUND",
    ON_DECK = "ON_DECK",
    GENERAL = "GENERAL",
    IN_THE_HOLE = "IN_THE_HOLE",
    MATCH_AWARENESS = "MATCH_AWARENESS",
  }
  
  // Registration workflow
  export enum RegistrationStatus {
    PENDING = "PENDING",
    PAID = "PAID",
    CANCELED = "CANCELED",
  }
  
  // Payment processing
  export enum PaymentStatus {
    INITIATED = "INITIATED",
    SUCCEEDED = "SUCCEEDED",
    FAILED = "FAILED",
    REFUNDED = "REFUNDED",
  }
  
  // Subscriptions
  export enum SubscriptionStatus {
    ACTIVE = "ACTIVE",
    PAST_DUE = "PAST_DUE",
    CANCELED = "CANCELED",
    UNPAID = "UNPAID",
  }
  
  // Tournament affiliation
  export enum AffiliationType {
    OPEN = "OPEN",
    SCHOOL = "SCHOOL",
    CLUB = "CLUB",
  }

  export const Roles = {
    Admin: Role.Admin,
    Coach: Role.Coach,
    Parent: Role.Parent,
    Wrestler: Role.Wrestler,
    Staff: Role.Staff,
    Volunteer: Role.Volunteer,
    SuperAdmin: Role.SuperAdmin,
    Referee: Role.Referee,
  } as const;
  
  // ✅ THIS IS THE KEY LINE
  export type RoleType = `${Role}`;

  // Bracket Structures
  export enum BracketStructureType {
    SINGLE_ELIMINATION = 'Single Elimination',
    DOUBLE_ELIMINATION = 'Double Elimination',
    ROUND_ROBIN = 'Round Robin',
    POOL_ELIMINATION = 'Pool + Elimination',
    CONSOLATION = 'Consolation Bracket',
    SWISS = 'Swiss System',
    COMPASS = 'Compass Bracket',
    SCISSOR = 'Scissor Bracket',
    LADDER = 'Ladder Bracket',
  }
  
  
  export const BracketStructureMap = {
    [BracketStructureType.SINGLE_ELIMINATION]: "Single Elimination",
    [BracketStructureType.DOUBLE_ELIMINATION]: "Double Elimination",
    [BracketStructureType.ROUND_ROBIN]: "Round Robin",
    [BracketStructureType.POOL_ELIMINATION]: "Pool Play",
    [BracketStructureType.CONSOLATION]: "Consolation Bracket",
    [BracketStructureType.SWISS]: "Swiss System",
    [BracketStructureType.COMPASS]: "Compass Bracket",
    [BracketStructureType.SCISSOR]: "Scissor Bracket",
    [BracketStructureType.LADDER]: "Ladder Bracket",
  } as const;
  
  export type BracketStructureName = keyof typeof BracketStructureMap;
  
  // Tournament Types
  export enum TournamentTypeLabel {
    YOUTH = "Youth",
    HIGH_SCHOOL = "High School",
    COLLEGE = "College",
    OPEN = "Open",
    DUAL = 'Dual Meet',
    LEAGUE = 'League',
  }
  
  export const TournamentTypeMap = {
    [TournamentTypeLabel.YOUTH]: "Youth",
    [TournamentTypeLabel.HIGH_SCHOOL]: "High School",
    [TournamentTypeLabel.COLLEGE]: "College",
    [TournamentTypeLabel.OPEN]: "Open",
    [TournamentTypeLabel.DUAL]: "Dual Meet",
    [TournamentTypeLabel.LEAGUE]: "League",
  } as const;
  
  export type TournamentTypeName = keyof typeof TournamentTypeMap;
  
  