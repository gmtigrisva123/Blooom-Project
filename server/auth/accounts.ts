/**
 * Accounts and their first workspace.
 *
 * Nobody ever lands in the product without somewhere to work: creating an
 * account creates "Không gian của <tên>" in the same transaction, and every
 * sign-in re-checks that at least one workspace exists.
 */
import { asc, eq } from 'drizzle-orm';
import { LIMITS } from '../../shared/kinds.js';
import type { OAuthProviderId, SessionDTO } from '../../shared/types.js';
import type { Db } from '../db/client.js';
import { users, workspaces, type UserRow, type WorkspaceRow } from '../db/schema.js';
import type { Env } from '../env.js';
import { toUser, toWorkspace } from '../lib/dto.js';
import { newId } from '../lib/ids.js';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function defaultWorkspaceName(name: string): string {
  const full = `Không gian của ${name.trim()}`;
  return full.length <= LIMITS.workspaceName ? full : 'Không gian của tôi';
}

/** A display name for someone who only gave an e-mail address. */
export function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  const words = local.split(/[._+-]+/).filter(Boolean);
  const name = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return (name || 'Bạn').slice(0, LIMITS.name);
}

export async function createAccount(
  db: Db,
  input: { email: string; name: string; passwordHash: string | null },
  now: Date
): Promise<UserRow> {
  return db.transaction(async (tx) => {
    const userId = newId('usr');
    const workspaceId = newId('ws');
    await tx.insert(users).values({
      id: userId,
      email: normalizeEmail(input.email),
      name: input.name.trim(),
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now
    });
    await tx.insert(workspaces).values({
      id: workspaceId,
      ownerId: userId,
      name: defaultWorkspaceName(input.name),
      createdAt: now,
      updatedAt: now
    });
    const [user] = await tx
      .update(users)
      .set({ lastWorkspaceId: workspaceId })
      .where(eq(users.id, userId))
      .returning();
    if (!user) throw new Error('Account insert returned no row');
    return user;
  });
}

export async function workspacesOf(db: Db, userId: string): Promise<WorkspaceRow[]> {
  return db
    .select()
    .from(workspaces)
    .where(eq(workspaces.ownerId, userId))
    .orderBy(asc(workspaces.createdAt));
}

export function enabledProviders(env: Env): OAuthProviderId[] {
  const out: OAuthProviderId[] = [];
  if (env.oauth.google) out.push('google');
  if (env.oauth.github) out.push('github');
  return out;
}

/** What the workspace needs to start: who you are and where you work. */
export async function sessionPayload(
  db: Db,
  env: Env,
  user: UserRow | null,
  now: Date
): Promise<SessionDTO> {
  const providers = enabledProviders(env);
  if (!user) return { user: null, workspaces: [], currentWorkspaceId: null, providers };

  let owned = await workspacesOf(db, user.id);
  if (owned.length === 0) {
    const [created] = await db
      .insert(workspaces)
      .values({
        id: newId('ws'),
        ownerId: user.id,
        name: defaultWorkspaceName(user.name),
        createdAt: now,
        updatedAt: now
      })
      .returning();
    if (created) owned = [created];
  }
  const current = owned.find((w) => w.id === user.lastWorkspaceId) ?? owned[0] ?? null;
  if (current && current.id !== user.lastWorkspaceId) {
    await db.update(users).set({ lastWorkspaceId: current.id }).where(eq(users.id, user.id));
  }
  return {
    user: toUser(user),
    workspaces: owned.map(toWorkspace),
    currentWorkspaceId: current?.id ?? null,
    providers
  };
}
