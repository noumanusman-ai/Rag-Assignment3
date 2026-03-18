import 'dotenv/config';
import postgres from 'postgres';
import { hashPassword } from 'better-auth/crypto';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
	console.error('DATABASE_URL is not set');
	process.exit(1);
}

const sql = postgres(DATABASE_URL);

async function seed() {
	const email = 'admin@example.com';
	const password = 'admin123';
	const name = 'Admin';

	console.log('Seeding admin user...');

	// Check if user already exists
	const existing = await sql`SELECT id FROM "user" WHERE email = ${email}`;
	if (existing.length > 0) {
		console.log(`User ${email} already exists (id: ${existing[0].id}). Updating role to admin...`);
		await sql`UPDATE "user" SET role = 'admin' WHERE email = ${email}`;
		console.log('Done.');
		await sql.end();
		return;
	}

	// Hash password using Better Auth's own hashing
	const hashedPassword = await hashPassword(password);

	const userId = crypto.randomUUID();
	const now = new Date();

	// Insert user
	await sql`
		INSERT INTO "user" (id, name, email, email_verified, role, created_at, updated_at)
		VALUES (${userId}, ${name}, ${email}, true, 'admin', ${now}, ${now})
	`;

	// Insert credential account (Better Auth stores password in the account table)
	const accountId = crypto.randomUUID();
	await sql`
		INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
		VALUES (${accountId}, ${userId}, 'credential', ${userId}, ${hashedPassword}, ${now}, ${now})
	`;

	console.log(`Admin user created:`);
	console.log(`  Email:    ${email}`);
	console.log(`  Password: ${password}`);
	console.log(`  Role:     admin`);
	console.log(`  ID:       ${userId}`);

	await sql.end();
}

seed().catch((err) => {
	console.error('Seed failed:', err.message);
	process.exit(1);
});
