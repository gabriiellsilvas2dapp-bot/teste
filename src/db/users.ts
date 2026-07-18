import { db } from './index.ts';
import { users } from './schema.ts';
import { eq } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string, name: string) {
  // First check if user exists by uid
  let existingUser = await db.select().from(users).where(eq(users.uid, uid));
  if (existingUser.length > 0) {
    return existingUser[0];
  }

  // If not, check if user exists by email (created manually by admin with CUST- prefix)
  if (email) {
    const existingByEmail = await db.select().from(users).where(eq(users.email, email));
    if (existingByEmail.length > 0) {
      // Update their uid to the real Firebase uid so they can login properly!
      const updatedUser = await db.update(users)
        .set({ uid, name: existingByEmail[0].name || name }) // preserve manual name or use Google's
        .where(eq(users.email, email))
        .returning();
      return updatedUser[0];
    }
  }

  // Otherwise, insert new user
  const result = await db.insert(users)
    .values({
      uid,
      email,
      name,
    })
    .returning();

  return result[0];
}
