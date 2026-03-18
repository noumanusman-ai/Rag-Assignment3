declare global {
	namespace App {
		interface Locals {
			user: {
				id: string;
				name: string;
				email: string;
				role: string;
				image?: string | null;
			} | null;
			session: {
				id: string;
				token: string;
			} | null;
		}
	}
}

export {};
