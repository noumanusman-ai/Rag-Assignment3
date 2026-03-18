import nodemailer from 'nodemailer';
import { env } from '$env/dynamic/private';

const transporter = nodemailer.createTransport({
	service: 'gmail',
	auth: {
		user: env.SMTP_USER,
		pass: env.SMTP_APP_PASSWORD
	}
});

export async function sendMail({ to, subject, html }: { to: string; subject: string; html: string }) {
	try {
		await transporter.sendMail({
			from: `"ArborVect Systems" <${env.SMTP_USER}>`,
			to,
			subject,
			html
		});
	} catch (err) {
		console.error('[Mail] Failed to send email:', { to, subject, error: (err as Error).message });
		throw new Error(`Failed to send email to ${to}: ${(err as Error).message}`);
	}
}
