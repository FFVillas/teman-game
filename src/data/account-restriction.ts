/**
 * What a suspended player sees when they try to log in.
 *
 * Deliberately limited to what the player is entitled to know: the rule they
 * broke and the dates. The moderator's internal note, the moderator's name
 * and who reported them never leave the admin console.
 */

export interface RestrictionNotice {
  username: string;
  avatar: string;
  type: "suspension";
  reason: string;
  issuedAt: string;
  expiresAt?: string;
}

/**
 * Handed from the login form to /account-restricted. sessionStorage rather
 * than the URL so account details never end up in history or logs.
 */
export const RESTRICTION_NOTICE_KEY = "temangame:restriction-notice";

// The words on that page are `t.restricted` (both languages).
