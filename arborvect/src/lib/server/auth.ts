import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from './db';
import { env } from '$env/dynamic/private';
import { sendMail } from './mail';
import * as schema from './schema';

export const auth = betterAuth({
	baseURL: env.BETTER_AUTH_URL ?? 'http://localhost:5173',
	database: drizzleAdapter(db, {
		provider: 'pg',
		schema
	}),
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: true,
		sendResetPassword: async ({ user, url }) => {
			await sendMail({
				to: user.email,
				subject: 'ARBORVECT // PASSWORD_RESET_REQUEST',
				html: buildEmail(
					'PASSWORD_RESET',
					`Operator <strong>${user.name || user.email}</strong>, a password reset was requested for your account.`,
					url,
					'Reset_Password'
				)
			});
		}
	},
	emailVerification: {
		sendOnSignUp: true,
		sendVerificationEmail: async ({ user, url }) => {
			await sendMail({
				to: user.email,
				subject: 'ARBORVECT // VERIFY_YOUR_EMAIL',
				html: buildEmail(
					'EMAIL_VERIFICATION',
					`Welcome, Operator <strong>${user.name || user.email}</strong>. Verify your email to activate your account.`,
					url,
					'Verify_Email'
				)
			});
		},
		autoSignInAfterVerification: true
	},
	socialProviders: {
		github: {
			clientId: env.GITHUB_CLIENT_ID!,
			clientSecret: env.GITHUB_CLIENT_SECRET!
		}
	},
	trustedOrigins: ['http://localhost:5173'],
	user: {
		additionalFields: {
			role: {
				type: 'string',
				defaultValue: 'user',
				input: false
			}
		}
	}
});

function buildEmail(heading: string, message: string, url: string, buttonLabel: string): string {
	return `
	<div style="background-color:#0a0a0a;padding:40px 20px;font-family:'Courier New',monospace;">
		<div style="max-width:480px;margin:0 auto;border:4px solid #262626;background:#0a0a0a;padding:32px;">
			<div style="border-bottom:2px solid #262626;padding-bottom:16px;margin-bottom:24px;">
				<span style="color:#6467f2;font-size:20px;font-weight:bold;letter-spacing:4px;text-transform:uppercase;">ARBOR_VECT.SYS</span>
			</div>
			<div style="background:#6467f2;color:#fff;font-size:10px;padding:4px 12px;display:inline-block;font-weight:bold;letter-spacing:3px;text-transform:uppercase;margin-bottom:20px;">
				${heading}
			</div>
			<p style="color:#cbd5e1;font-size:14px;line-height:1.7;margin:16px 0;text-transform:uppercase;">
				${message}
			</p>
			<a href="${url}" style="display:inline-block;background:#6467f2;color:#fff;font-weight:bold;padding:14px 32px;text-decoration:none;font-size:12px;letter-spacing:3px;text-transform:uppercase;border-bottom:4px solid #312e81;border-right:4px solid #312e81;margin:20px 0;">
				&gt; ${buttonLabel}
			</a>
			<p style="color:#475569;font-size:11px;margin-top:24px;text-transform:uppercase;word-break:break-all;">
				Direct_Link: ${url}
			</p>
			<div style="border-top:2px solid #262626;margin-top:24px;padding-top:16px;">
				<p style="color:#334155;font-size:10px;letter-spacing:2px;text-transform:uppercase;">
					&copy; 2024 ARBORVECT_INC. ALL_RIGHTS_RESERVED.
				</p>
			</div>
		</div>
	</div>`;
}
