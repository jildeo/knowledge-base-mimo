<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import api from '../../api/client.js';

const operations = ref([]);
const isOpen = ref(true);
const autoScroll = ref(true);
let pollTimer = null;
let lastTimestamp = 0;

onMounted(() => {
	fetchOperations();
	pollTimer = setInterval(fetchOperations, 1500);
});

onUnmounted(() => {
	if (pollTimer) clearInterval(pollTimer);
});

async function fetchOperations() {
	try {
		const params = lastTimestamp ? `?since=${lastTimestamp}` : '';
		const data = await api.getSafe(`/operations${params}`);
		if (!data) return;
		if (data.operations.length > 0) {
			for (const op of data.operations) {
				const idx = operations.value.findIndex((o) => o.id === op.id);
				if (idx !== -1) {
					operations.value[idx] = op;
				} else {
					operations.value.push(op);
				}
			}
			lastTimestamp = Math.max(...data.operations.map((o) => o.timestamp));

			if (autoScroll.value) {
				await nextTick();
				const el = document.querySelector('.ops-list');
				if (el) el.scrollTop = el.scrollHeight;
			}
		}
	} catch {
		// ignore
	}
}

async function clearLog() {
	operations.value = [];
	lastTimestamp = 0;
	await api.getSafe('/operations'); // just to check connectivity
	try { await api.delete('/operations'); } catch { /* ignore */ }
}

function formatTime(ts) {
	return new Date(ts).toLocaleTimeString();
}

function statusIcon(status) {
	if (status === 'success') return '\u2714';
	if (status === 'error') return '\u2718';
	if (status === 'running') return '\u25CB';
	return '\u2014';
}

function statusClass(status) {
	if (status === 'success') return 'op-success';
	if (status === 'error') return 'op-error';
	if (status === 'running') return 'op-running';
	return 'op-idle';
}

function typeLabel(type) {
	const labels = { llm: 'LLM', analysis: 'Analysis', embedding: 'Embed', system: 'System' };
	return labels[type] || type;
}
</script>

<template>
	<div class="ops-panel" :class="{ closed: !isOpen }">
		<button class="ops-toggle" @click="isOpen = !isOpen" :title="isOpen ? 'Collapse' : 'Expand'">
			<span class="ops-toggle-icon">{{ isOpen ? '\u2039' : '\u203A' }}</span>
			<span v-if="!isOpen" class="ops-badge" v-show="operations.length > 0">
				{{ operations.length }}
			</span>
		</button>

		<div v-if="isOpen" class="ops-content">
			<div class="ops-header">
				<h3>Operations</h3>
				<div class="ops-actions">
					<label class="auto-scroll-label">
						<input type="checkbox" v-model="autoScroll" />
						Auto
					</label>
					<button class="btn-clear" @click="clearLog" title="Clear log">&times;</button>
				</div>
			</div>

			<div class="ops-list" v-if="operations.length > 0">
				<div
					v-for="op in operations"
					:key="op.id"
					class="op-item"
					:class="statusClass(op.status)"
				>
					<div class="op-row">
						<span class="op-icon" :class="statusClass(op.status)">{{ statusIcon(op.status) }}</span>
						<span class="op-type">{{ typeLabel(op.type) }}</span>
						<span class="op-action">{{ op.action }}</span>
						<span class="op-provider" v-if="op.provider">{{ op.provider }}</span>
						<span class="op-time">{{ formatTime(op.timestamp) }}</span>
					</div>
					<div class="op-detail" v-if="op.detail">{{ op.detail }}</div>
				</div>
			</div>

			<div v-else class="ops-empty">
				No operations yet
			</div>
		</div>
	</div>
</template>

<style scoped>
.ops-panel {
	position: fixed;
	right: 0;
	top: 0;
	bottom: 0;
	display: flex;
	z-index: 100;
	transition: width 0.2s ease;
}

.ops-panel.closed {
	width: 40px;
}

.ops-panel:not(.closed) {
	width: 380px;
}

.ops-toggle {
	width: 40px;
	background: var(--bg-card);
	border: none;
	border-left: 1px solid var(--border-light);
	cursor: pointer;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 18px;
	color: var(--text-secondary);
	position: relative;
	flex-shrink: 0;
}

.ops-toggle:hover {
	background: var(--bg-secondary);
}

.ops-toggle-icon {
	font-size: 20px;
	font-weight: bold;
}

.ops-badge {
	position: absolute;
	top: 8px;
	right: 6px;
	background: var(--accent);
	color: white;
	font-size: 10px;
	padding: 1px 5px;
	border-radius: 8px;
	font-weight: 600;
}

.ops-content {
	flex: 1;
	background: var(--bg-card);
	border-left: 1px solid var(--border-light);
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

.ops-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 12px 16px;
	border-bottom: 1px solid var(--border-light);
}

.ops-header h3 {
	margin: 0;
	font-size: 13px;
	text-transform: uppercase;
	letter-spacing: 0.5px;
	color: var(--text-secondary);
}

.ops-actions {
	display: flex;
	align-items: center;
	gap: 8px;
}

.auto-scroll-label {
	font-size: 11px;
	color: var(--text-muted);
	display: flex;
	align-items: center;
	gap: 4px;
	cursor: pointer;
}

.auto-scroll-label input {
	width: 12px;
	height: 12px;
}

.btn-clear {
	background: none;
	border: none;
	color: var(--text-muted);
	font-size: 16px;
	cursor: pointer;
	padding: 0 4px;
}

.btn-clear:hover {
	color: var(--danger);
}

.ops-list {
	flex: 1;
	overflow-y: auto;
	padding: 8px;
}

.op-item {
	padding: 8px 10px;
	border-radius: var(--radius-sm);
	margin-bottom: 4px;
	border-left: 3px solid transparent;
	transition: background 0.15s ease;
}

.op-item:hover {
	background: var(--bg-hover);
}

.op-item.op-success {
	border-left-color: var(--success);
}

.op-item.op-error {
	border-left-color: var(--danger);
	background: #fef5f5;
}

.op-item.op-running {
	border-left-color: var(--accent);
	background: #f5fafd;
}

.op-row {
	display: flex;
	align-items: center;
	gap: 6px;
	font-size: 12px;
}

.op-icon {
	font-size: 11px;
	width: 16px;
	text-align: center;
	flex-shrink: 0;
}

.op-icon.op-success {
	color: var(--success);
}

.op-icon.op-error {
	color: var(--danger);
}

.op-icon.op-running {
	color: var(--accent);
	animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.4; }
}

.op-type {
	font-weight: 600;
	color: var(--text-primary);
	padding: 1px 5px;
	background: var(--bg-secondary);
	border-radius: 3px;
	font-size: 10px;
	text-transform: uppercase;
}

.op-action {
	color: var(--text-secondary);
	font-weight: 500;
}

.op-provider {
	color: var(--accent);
	font-size: 11px;
}

.op-time {
	margin-left: auto;
	color: var(--text-muted);
	font-size: 11px;
	flex-shrink: 0;
}

.op-detail {
	font-size: 11px;
	color: var(--text-muted);
	margin-top: 4px;
	line-height: 1.4;
	word-break: break-word;
}

.ops-empty {
	padding: 24px;
	text-align: center;
	color: var(--text-muted);
	font-size: 13px;
}
</style>
