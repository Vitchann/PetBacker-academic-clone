import "server-only";
import type { SessionUser } from "../auth";
import { db, tx } from "../db";

export async function getAccount(user: SessionUser) {
  const u = await db.user.findUniqueOrThrow({ where: { user_id: user.id }, include: { backer_profile: true } });
  return {
    id: u.user_id,
    displayName: u.display_name,
    email: u.email,
    joinedAt: u.created_at,
    isBacker: Boolean(u.backer_profile),
    bio: u.backer_profile?.bio ?? null,
    verificationLabel: u.backer_profile?.verification_label ?? null,
  };
}

/** UC-20. The bio belongs to BackerProfile, so only Backers have one. */
export async function updateAccount(user: SessionUser, input: { displayName: string; bio: string | null }) {
  await tx(async (t) => {
    await t.user.update({ where: { user_id: user.id }, data: { display_name: input.displayName } });
    if (user.isBacker) await t.backerProfile.update({ where: { user_id: user.id }, data: { bio: input.bio } });
  });
  return { saved: true };
}
