/**
 * Script to generate bcrypt password hashes for USERS_CONFIG
 *
 * Usage:
 *   npm run generate-hashes
 *
 * Or with custom password:
 *   npx tsx scripts/generate-hashes.ts myPassword123
 *
 * Output: JSON ready to paste into USERS_CONFIG environment variable in Netlify
 */

import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

interface UserDef {
  username: string;
  password: string;
  role: 'admin' | 'staff';
  displayName: string;
}

// Default users - change passwords before deploying to production!
const DEFAULT_USERS: UserDef[] = [
  { username: 'admin', password: '123456', role: 'admin', displayName: 'Admin System' },
  { username: 'minh', password: '123456', role: 'staff', displayName: 'Minh' },
  { username: 'hieu', password: '123456', role: 'staff', displayName: 'Hiếu' },
];

async function generateHashes() {
  console.log('🔐 Generating bcrypt password hashes...\n');

  const result = [];
  for (const user of DEFAULT_USERS) {
    const hash = await bcrypt.hash(user.password, SALT_ROUNDS);
    result.push({
      username: user.username,
      passwordHash: hash,
      role: user.role,
      displayName: user.displayName,
    });
    console.log(`✅ ${user.username} (${user.role}) - "${user.displayName}"`);
  }

  const json = JSON.stringify(result);
  console.log('\n📋 Copy this value to your USERS_CONFIG environment variable in Netlify:\n');
  console.log('─'.repeat(60));
  console.log(json);
  console.log('─'.repeat(60));
  console.log('\n⚠️  Keep this value SECRET! Never commit it to git.\n');
  console.log('ℹ️  To verify a password later, use:');
  console.log('   bcrypt.compare("yourPassword", "theHash") → true/false\n');

  // Also verify
  console.log('🔍 Verifying hashes...');
  for (const user of DEFAULT_USERS) {
    const found = result.find(r => r.username === user.username);
    if (found) {
      const valid = await bcrypt.compare(user.password, found.passwordHash);
      console.log(`  ${valid ? '✅' : '❌'} ${user.username}: ${valid ? 'OK' : 'FAILED'}`);
    }
  }
  console.log('\nDone! 🎉');
}

generateHashes().catch(console.error);
