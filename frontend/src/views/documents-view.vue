<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import PageHeader from '../components/layout/page-header.vue';
import ReviewModal from '../components/documents/review-modal.vue';
import api from '../api/client.js';

const documents = ref([]);
const loading = ref(true);
const showUpload = ref(false);
const dragOver = ref(false);
const uploading = ref(false);

// Review state
const reviewingDocId = ref(null);
const reviewPayload = ref(null);
const pollingDocId = ref(null);
let pollTimer = null;

onMounted(async () => {
	try {
		const data = await api.get('/documents');
		documents.value = data.documents;
	} catch (e) {
		console.error('Failed to load documents:', e);
	} finally {
		loading.value = false;
	}
});

onUnmounted(() => {
	clearPolling();
});

function onDragOver(e) {
	e.preventDefault();
	dragOver.value = true;
}

function onDragLeave() {
	dragOver.value = false;
}

function onDrop(e) {
	e.preventDefault();
	dragOver.value = false;
	const files = e.dataTransfer.files;
	if (files.length) uploadFiles(files);
}

function onFileSelect(e) {
	const files = e.target.files;
	if (files.length) uploadFiles(files);
}

async function uploadFiles(files) {
	uploading.value = true;
	for (const file of files) {
		const formData = new FormData();
		formData.append('file', file);
		try {
			const doc = await fetch('/api/documents', { method: 'POST', body: formData }).then((r) => r.json());
			if (doc.id) {
				startPolling(doc.id);
			}
		} catch (e) {
			console.error('Upload failed:', e);
		}
	}
	uploading.value = false;
	showUpload.value = false;
	const data = await api.get('/documents');
	documents.value = data.documents;
}

function startPolling(docId) {
	pollingDocId.value = docId;
	clearPolling();
	pollTimer = setInterval(async () => {
		try {
			const doc = await api.get(`/documents/${docId}`);
			if (doc.status === 'reviewing') {
				clearPolling();
				pollingDocId.value = null;
				const payload = await api.get(`/documents/${docId}/review`);
				reviewingDocId.value = docId;
				reviewPayload.value = payload;
			} else if (doc.status === 'ready' || doc.status === 'error') {
				clearPolling();
				pollingDocId.value = null;
				refreshList();
			}
		} catch {
			clearPolling();
			pollingDocId.value = null;
		}
	}, 2000);
}

function clearPolling() {
	if (pollTimer) {
		clearInterval(pollTimer);
		pollTimer = null;
	}
}

async function refreshList() {
	try {
		const data = await api.get('/documents');
		documents.value = data.documents;
	} catch (e) {
		console.error('Failed to load documents:', e);
	}
}

async function onReviewConfirm(decisions) {
	try {
		await api.post(`/documents/${reviewingDocId.value}/confirm-review`, { decisions });
	} catch (e) {
		console.error('Confirm failed:', e);
	}
	reviewingDocId.value = null;
	reviewPayload.value = null;
	refreshList();
}

async function onReviewDiscard() {
	try {
		await api.post(`/documents/${reviewingDocId.value}/discard-review`);
	} catch (e) {
		console.error('Discard failed:', e);
	}
	reviewingDocId.value = null;
	reviewPayload.value = null;
	refreshList();
}

function statusColor(status) {
	if (status === 'ready') return 'success';
	if (status === 'error') return 'danger';
	return 'warning';
}
</script>

<template>
	<div class="documents">
		<PageHeader title="Documents" description="Manage your ingested documents">
			<template #actions>
				<button class="btn btn-primary" @click="showUpload = !showUpload">
					+ Upload
				</button>
			</template>
		</PageHeader>

		<div v-if="showUpload" class="upload-zone card" :class="{ dragover: dragOver }"
			@dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop">
			<div v-if="uploading" class="empty-state">
				<div class="loading-spinner" style="margin: 0 auto;"></div>
				<p>Uploading...</p>
			</div>
			<div v-else class="empty-state">
				<p>Drag & drop files here, or</p>
				<label class="btn btn-secondary" style="cursor: pointer;">
					Browse files
					<input type="file" multiple accept=".pdf,.md,.txt,.csv,.xlsx,.xls,.docx,.doc,.drawio,.svg,.xml,.excalidraw" @change="onFileSelect" hidden />
				</label>
				<p style="font-size: 12px; color: var(--text-muted); margin-top: 8px;">
					PDF, Word, Excel, CSV, Markdown, Text, DrawIO, SVG, Excalidraw
				</p>
			</div>
		</div>

		<div v-if="loading" class="empty-state">
			<div class="loading-spinner" style="margin: 0 auto;"></div>
		</div>

		<div v-else-if="documents.length === 0 && !showUpload" class="empty-state">
			<p>No documents yet. Upload your first file to get started.</p>
		</div>

		<div v-else class="document-list">
			<div v-for="doc in documents" :key="doc.id" class="document-card card">
				<div class="doc-header">
					<span class="doc-name">{{ doc.filename }}</span>
					<span class="tag" :class="`tag-${statusColor(doc.status)}`">{{ doc.status }}</span>
				</div>
				<div class="doc-meta">
					<span>{{ doc.word_count }} words</span>
					<span>{{ doc.file_type }}</span>
					<span>{{ doc.created_at }}</span>
				</div>
			</div>
		</div>

		<ReviewModal
			v-if="reviewingDocId && reviewPayload"
			:document-id="reviewingDocId"
			:payload="reviewPayload"
			@confirm="onReviewConfirm"
			@discard="onReviewDiscard"
		/>
	</div>
</template>

<style scoped>
.upload-zone {
	margin-bottom: 24px;
	border: 2px dashed var(--border);
	transition: all 0.2s ease;
}

.upload-zone.dragover {
	border-color: var(--accent);
	background: var(--accent-light);
}

.document-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.document-card {
	padding: 16px 20px;
}

.doc-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 8px;
}

.doc-name {
	font-weight: 600;
	font-size: 15px;
}

.doc-meta {
	display: flex;
	gap: 16px;
	font-size: 13px;
	color: var(--text-muted);
}
</style>
