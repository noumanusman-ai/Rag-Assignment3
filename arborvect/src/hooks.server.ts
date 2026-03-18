import { auth } from '$lib/server/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { redirect, type Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	// Better Auth handles /api/auth/* routes internally
	// We must pass ALL requests through so it can intercept its own routes
	const authResponse = await svelteKitHandler({ event, resolve, auth } as any);

	// If Better Auth handled it (api/auth routes), return its response
	if (event.url.pathname.startsWith('/api/auth')) {
		return authResponse;
	}

	// Resolve session for all other routes
	const sessionData = await auth.api.getSession({
		headers: event.request.headers
	});

	if (sessionData) {
		event.locals.user = {
			id: sessionData.user.id,
			name: sessionData.user.name,
			email: sessionData.user.email,
			role: (sessionData.user as any).role ?? 'user',
			image: sessionData.user.image
		};
		event.locals.session = {
			id: sessionData.session.id,
			token: sessionData.session.token
		};
	} else {
		event.locals.user = null;
		event.locals.session = null;
	}

	const path = event.url.pathname;

	// Protect dashboard and admin routes
	if (path.startsWith('/dashboard') || path.startsWith('/admin') || (path.startsWith('/api/') && !path.startsWith('/api/auth'))) {
		if (!event.locals.user) {
			if (path.startsWith('/api/')) {
				return new Response(JSON.stringify({ error: 'Unauthorized' }), {
					status: 401,
					headers: { 'Content-Type': 'application/json' }
				});
			}
			throw redirect(303, '/signin');
		}
	}

	// Protect admin routes — require admin role
	if (path.startsWith('/admin')) {
		if (event.locals.user?.role !== 'admin') {
			throw redirect(303, '/dashboard');
		}
	}

	// Role-based redirect: admins hitting /dashboard go to /admin
	if (path === '/dashboard' && event.locals.user?.role === 'admin') {
		throw redirect(303, '/admin');
	}

	return resolve(event);
};
