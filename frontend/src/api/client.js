const BASE_URL = '/api';

async function request(path, options = {}) {
	const url = `${BASE_URL}${path}`;
	const config = {
		headers: { 'Content-Type': 'application/json' },
		...options,
	};

	if (config.body && typeof config.body === 'object') {
		config.body = JSON.stringify(config.body);
	}

	const res = await fetch(url, config);

	if (!res.ok) {
		const error = await res.json().catch(() => ({ error: res.statusText }));
		throw new Error(error.error || 'Request failed');
	}

	return res.json();
}

export const api = {
	get: (path) => request(path),
	post: (path, body) => request(path, { method: 'POST', body }),
	patch: (path, body) => request(path, { method: 'PATCH', body }),
	delete: (path) => request(path, { method: 'DELETE' }),
};

export default api;
