import type { ExpiryDateType, ExpiryDecision, ExpiryRule, StorageMethod } from "./pantry";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface CalculateExpiryInput {
  purchasedOn: string;
  openedOn?: string | null;
  printedExpiryDate?: string | null;
  printedDateType?: ExpiryDateType;
  userExpiryDate?: string | null;
  storageMethod: StorageMethod;
  expiryRules: readonly ExpiryRule[];
  today?: string;
  expiringSoonDays?: number;
}

function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    throw new Error(`Invalid ISO date: ${value}`);
  }
  return new Date(Date.UTC(year, month - 1, day));
}

function formatIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function addDays(value: string, days: number): string {
  return formatIsoDate(new Date(parseIsoDate(value).getTime() + days * DAY_IN_MS));
}

export function differenceInCalendarDays(later: string, earlier: string): number {
  return Math.round((parseIsoDate(later).getTime() - parseIsoDate(earlier).getTime()) / DAY_IN_MS);
}

export function selectExpiryRule(
  rules: readonly ExpiryRule[],
  storageMethod: StorageMethod,
  containerState: ExpiryRule["containerState"],
): ExpiryRule | null {
  return (
    rules.find(
      (rule) =>
        rule.isActive &&
        rule.storageMethod === storageMethod &&
        rule.containerState === containerState,
    ) ?? null
  );
}

function statusFor(daysRemaining: number, expiringSoonDays: number): ExpiryDecision["status"] {
  if (daysRemaining < 0) return "expired";
  if (daysRemaining <= expiringSoonDays) return "expiring_soon";
  return "fresh";
}

export function calculateExpiry(input: CalculateExpiryInput): ExpiryDecision {
  const today = input.today ?? formatIsoDate(new Date());
  const expiringSoonDays = input.expiringSoonDays ?? 3;

  const chosenDate =
    input.userExpiryDate ?? input.printedExpiryDate ?? estimateFromRule(input) ?? null;

  if (!chosenDate) {
    return {
      expiresOn: null,
      source: "unknown",
      dateType: "unknown",
      daysRemaining: null,
      status: "unknown",
      estimated: false,
      ruleId: null,
      ruleVersion: null,
    };
  }

  const daysRemaining = differenceInCalendarDays(chosenDate, today);
  const source = input.userExpiryDate
    ? "user"
    : input.printedExpiryDate
      ? "printed"
      : "rule_estimated";

  return {
    expiresOn: chosenDate,
    source,
    dateType:
      input.userExpiryDate || input.printedExpiryDate
        ? (input.printedDateType ?? "best_before")
        : "use_by",
    daysRemaining,
    status: statusFor(daysRemaining, expiringSoonDays),
    estimated: source === "rule_estimated",
    ruleId: source === "rule_estimated" ? (estimatedRule(input)?.id ?? null) : null,
    ruleVersion: source === "rule_estimated" ? (estimatedRule(input)?.version ?? null) : null,
  };
}

function estimatedRule(input: CalculateExpiryInput): ExpiryRule | null {
  return selectExpiryRule(
    input.expiryRules,
    input.storageMethod,
    input.openedOn ? "opened" : "sealed",
  );
}

function estimateFromRule(input: CalculateExpiryInput): string | null {
  const rule = estimatedRule(input);
  if (!rule) return null;

  const baseDate = input.openedOn ?? input.purchasedOn;
  return addDays(baseDate, rule.shelfLifeDays);
}
