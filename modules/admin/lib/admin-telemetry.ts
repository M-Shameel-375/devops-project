import type { AuditRow } from "@/modules/admin/server/admin-log";
import type { Overview, User, UserDetails, UserStatus } from "@/modules/admin/components/types";

export interface DirectoryHealthSummary {
  totalUsers: number;
  activeCount: number;
  pendingCount: number;
  suspendedCount: number;
  verifiedCount: number;
  averageProfileCompletion: number;
  averageTrustScore: number;
}

export interface LearnerReadinessSnapshot {
  userId: string;
  displayName: string;
  roleLabel: string;
  status: UserStatus;
  teachingSkillCount: number;
  learningSkillCount: number;
  totalSkillExchangeItems: number;
  recentHistoryCount: number;
}

export interface PlatformPulseSummary {
  weeklyGrowthRatioPercent: number;
  weeklyActiveSharePercent: number;
  openReportsCount: number;
  recentAuditEntriesCount: number;
  latestSignupLabel: string | null;
}

/**
 * Computes aggregate health metrics for a list of user directory rows.
 */
export function summarizeUserDirectory(users: readonly User[]): DirectoryHealthSummary {
  if (users.length === 0) {
    return {
      totalUsers: 0,
      activeCount: 0,
      pendingCount: 0,
      suspendedCount: 0,
      verifiedCount: 0,
      averageProfileCompletion: 0,
      averageTrustScore: 0,
    };
  }

  let activeCount = 0;
  let pendingCount = 0;
  let suspendedCount = 0;
  let verifiedCount = 0;
  let completionSum = 0;
  let trustSum = 0;

  for (const member of users) {
    if (member.status === "Active") activeCount += 1;
    else if (member.status === "Pending") pendingCount += 1;
    else if (member.status === "Suspended") suspendedCount += 1;

    if (member.verified) verifiedCount += 1;
    completionSum += Math.max(0, Math.min(100, member.profileCompletion));
    trustSum += Math.max(0, member.trust);
  }

  const count = users.length;
  return {
    totalUsers: count,
    activeCount,
    pendingCount,
    suspendedCount,
    verifiedCount,
    averageProfileCompletion: Math.round(completionSum / count),
    averageTrustScore: Math.round((trustSum / count) * 10) / 10,
  };
}

/**
 * Builds a structured snapshot of an individual learner or admin profile details record.
 */
export function buildLearnerReadinessSnapshot(details: UserDetails): LearnerReadinessSnapshot {
  const teachCount = details.skills.teach.length;
  const learnCount = details.skills.learn.length;
  const totalSkillExchangeItems =
    teachCount + learnCount + details.counts.offers + details.counts.sessions;

  return {
    userId: details.id,
    displayName: details.name.trim() || details.email,
    roleLabel: details.isRoot ? `${details.role} (Root)` : details.role,
    status: details.status,
    teachingSkillCount: teachCount,
    learningSkillCount: learnCount,
    totalSkillExchangeItems,
    recentHistoryCount: details.history.length,
  };
}

/**
 * Derives high-level weekly engagement and moderation ratios from overview telemetry.
 */
export function summarizePlatformPulse(overview: Overview): PlatformPulseSummary {
  const { users, newThisWeek, activeThisWeek, reports } = overview.totals;
  const baseUsers = Math.max(1, users);

  const weeklyGrowthRatioPercent =
    users === 0 ? 0 : Math.round((Math.max(0, newThisWeek) / baseUsers) * 100);
  const weeklyActiveSharePercent =
    users === 0
      ? 0
      : Math.min(100, Math.round((Math.max(0, activeThisWeek) / baseUsers) * 100));

  const lastSignup =
    overview.signups.length > 0 ? overview.signups[overview.signups.length - 1] : null;

  return {
    weeklyGrowthRatioPercent,
    weeklyActiveSharePercent,
    openReportsCount: Math.max(0, reports),
    recentAuditEntriesCount: overview.recent.length,
    latestSignupLabel: lastSignup ? `${lastSignup.label} (${lastSignup.count})` : null,
  };
}

/**
 * Groups audit rows by their action string for quick operational inspection.
 */
export function countAuditRowsByAction(rows: readonly AuditRow[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const key = row.action.trim() || "unknown";
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
