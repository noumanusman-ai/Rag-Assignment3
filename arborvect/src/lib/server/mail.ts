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
	await transporter.sendMail({
		from: `"ArborVect Systems" <${env.SMTP_USER}>`,
		to,
		subject,
		html
	});
}
