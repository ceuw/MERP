import { User } from '../models/User.js';
import { env } from '../config/env.js';

const owners = [env.owner1, env.owner2];

export async function seedOwners() {
  for (const owner of owners) {
    if (!owner.email || !owner.password) continue;
    const existing = await User.findOne({ email: owner.email.toLowerCase().trim() });
    if (existing) continue;
    await User.create({
      name: owner.name,
      email: owner.email,
      password: owner.password,
      role: 'owner',
    });
    console.log(`Seeded owner account: ${owner.email}`);
  }
}
