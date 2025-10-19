// File: server/scripts/hashPasswords.cjs
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config(); // Load DB config from .env

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function hashUserPasswords() {
  try {
    const res = await pool.query(
      `SELECT "id", "password" FROM "User" WHERE "password" NOT LIKE '$2b$%'`
    );

    let updatedCount = 0;

    for (const user of res.rows) {
      const plain = user.password;
      if (plain.startsWith('$2b$')) continue;

      const hashed = await bcrypt.hash(plain, 10);
      await pool.query(
        `UPDATE "User" SET "password" = $1 WHERE "id" = $2`,
        [hashed, user.id]
      );
      console.log(`✅ Password hashed for user ID: ${user.id}`);
      updatedCount++;
    }

    console.log(`🎉 Updated ${updatedCount} user password(s).`);
  } catch (err) {
    console.error('❌ Error hashing passwords:', err);
  } finally {
    await pool.end();
  }
}

hashUserPasswords();
