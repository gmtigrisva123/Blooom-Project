/**
 * Who stands behind this copy of Blooom, as the pages that need it say it.
 *
 * Set at build time (see .env.example):
 *   VITE_CONTACT_EMAIL  general contact, privacy requests
 *   VITE_PRESS_EMAIL    press enquiries (falls back to the contact address)
 * Without them the pages point to the project's GitHub instead of inventing
 * an address nobody reads.
 */
import { REPO_URL } from './meta.js';

const env = import.meta.env ?? {};

export const CONTACT_EMAIL = (env.VITE_CONTACT_EMAIL || '').trim();
export const PRESS_EMAIL = (env.VITE_PRESS_EMAIL || '').trim() || CONTACT_EMAIL;

export const OPERATOR = 'Viet Anh Ho';
export const LAUNCHED = 'tháng 12 năm 2026';

export const REPO = REPO_URL;
export const ISSUES_URL = `${REPO_URL}/issues/new/choose`;
export const SECURITY_URL = `${REPO_URL}/security/advisories/new`;

/** The workspace needs the API server; static-only builds leave it out. */
export const WORKSPACE = env.VITE_WORKSPACE !== 'off';

/** "1 tháng 12 năm 2026" from "2026-12-01". */
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} tháng ${m} năm ${y}`;
}
