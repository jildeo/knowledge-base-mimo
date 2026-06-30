const operations = [];
let nextId = 1;
const MAX_OPERATIONS = 200;

export function addOperation(op) {
	if (op.id) {
		const idx = operations.findIndex((o) => o.id === op.id);
		if (idx !== -1) {
			operations[idx] = { ...operations[idx], ...op, updatedAt: Date.now() };
			return op.id;
		}
	}

	const entry = {
		id: nextId++,
		timestamp: Date.now(),
		...op,
		updatedAt: Date.now(),
	};

	operations.push(entry);

	if (operations.length > MAX_OPERATIONS) {
		operations.splice(0, operations.length - MAX_OPERATIONS);
	}

	return entry.id;
}

export function getOperations({ since, limit = 50 } = {}) {
	let ops = operations;
	if (since) {
		ops = ops.filter((o) => o.timestamp > since);
	}
	return ops.slice(-limit);
}

export function clearOperations() {
	operations.length = 0;
}
