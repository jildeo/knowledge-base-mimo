<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
	documentId: { type: Number, required: true },
	payload: { type: Object, required: true },
});

const emit = defineEmits(['confirm', 'discard']);

const decisions = ref({});

function getDecision(type, index) {
	const key = `${type}:${index}`;
	if (decisions.value[key] !== undefined) return decisions.value[key];
	return props.payload[`${type}s`]?.[index]?.action || 'create';
}

function toggleDecision(type, index) {
	const key = `${type}:${index}`;
	const current = getDecision(type, index);
	decisions.value[key] = current === 'create' ? 'ignore' : 'create';
}

function selectAll(action) {
	for (const [key] of Object.entries(decisions.value)) {
		decisions.value[key] = action;
	}
	for (let i = 0; i < (props.payload.concepts?.length || 0); i++) {
		decisions.value[`concept:${i}`] = action;
	}
	for (let i = 0; i < (props.payload.relations?.length || 0); i++) {
		decisions.value[`relation:${i}`] = action;
	}
	for (let i = 0; i < (props.payload.categories?.length || 0); i++) {
		decisions.value[`category:${i}`] = action;
	}
}

function onConfirm() {
	const decisionsList = [];
	for (const [key, action] of Object.entries(decisions.value)) {
		const [type, index] = key.split(':');
		decisionsList.push({ type, index: Number(index), action });
	}
	emit('confirm', decisionsList);
}

function onDiscard() {
	emit('discard');
}

const conceptCount = computed(() => props.payload.concepts?.length || 0);
const relationCount = computed(() => props.payload.relations?.length || 0);
const categoryCount = computed(() => props.payload.categories?.length || 0);
const inconsistencyCount = computed(() => {
	let count = 0;
	for (const c of props.payload.concepts || []) {
		if (c.inconsistency) count++;
	}
	for (const r of props.payload.relations || []) {
		if (r.inconsistency) count++;
	}
	return count;
});
</script>

<template>
	<div class="modal-overlay" @click.self="$emit('discard')">
		<div class="modal card">
			<div class="modal-header">
				<h2>Review Analysis Results</h2>
				<button class="btn-close" @click="$emit('discard')">&times;</button>
			</div>

			<div class="modal-body">
				<!-- Summary -->
				<section v-if="payload.summary" class="review-section">
					<h3>Summary</h3>
					<p class="summary-text">{{ payload.summary }}</p>
				</section>

				<!-- Stats bar -->
				<div class="stats-bar">
					<span class="stat">{{ conceptCount }} concepts</span>
					<span class="stat">{{ relationCount }} relations</span>
					<span class="stat">{{ categoryCount }} categories</span>
					<span v-if="inconsistencyCount > 0" class="stat stat-warn">
						{{ inconsistencyCount }} inconsistencies
					</span>
				</div>

				<!-- Select All Controls -->
				<div class="select-all-bar">
					<span class="select-label">Bulk actions:</span>
					<button class="btn btn-sm btn-secondary" @click="selectAll('create')">Override All</button>
					<button class="btn btn-sm btn-secondary" @click="selectAll('ignore')">Ignore All</button>
				</div>

				<!-- Concepts -->
				<section v-if="conceptCount > 0" class="review-section">
					<h3>Concepts</h3>
					<div class="review-list">
						<div
							v-for="(c, i) in payload.concepts"
							:key="i"
							class="review-item"
							:class="{ ignored: getDecision('concept', i) === 'ignore', warn: c.inconsistency }"
						>
							<div class="item-header">
								<div class="item-info">
									<span class="item-name">{{ c.name }}</span>
									<span class="tag">{{ c.type }}</span>
									<span v-if="c.inconsistency" class="tag tag-warning">!</span>
								</div>
								<button
									class="toggle-btn"
									:class="{ active: getDecision('concept', i) === 'create' }"
									@click="toggleDecision('concept', i)"
								>
									{{ getDecision('concept', i) === 'create' ? 'Ingest' : 'Ignore' }}
								</button>
							</div>
							<p v-if="c.description" class="item-desc">{{ c.description }}</p>
							<p v-if="c.inconsistency" class="item-warning">{{ c.inconsistency }}</p>
							<p v-if="c.existing" class="item-existing">
								Existing: {{ c.existing.description || c.existing.concept_type }}
							</p>
						</div>
					</div>
				</section>

				<!-- Relations -->
				<section v-if="relationCount > 0" class="review-section">
					<h3>Relations</h3>
					<div class="review-list">
						<div
							v-for="(r, i) in payload.relations"
							:key="i"
							class="review-item"
							:class="{ ignored: getDecision('relation', i) === 'ignore', warn: r.inconsistency }"
						>
							<div class="item-header">
								<div class="item-info">
									<span class="item-name">{{ r.source }}</span>
									<span class="relation-arrow">&rarr;</span>
									<span class="item-name">{{ r.target }}</span>
									<span class="tag">{{ r.type }}</span>
									<span v-if="r.inconsistency" class="tag tag-warning">!</span>
								</div>
								<button
									class="toggle-btn"
									:class="{ active: getDecision('relation', i) === 'create' }"
									@click="toggleDecision('relation', i)"
								>
									{{ getDecision('relation', i) === 'create' ? 'Ingest' : 'Ignore' }}
								</button>
							</div>
							<p v-if="r.description" class="item-desc">{{ r.description }}</p>
							<p v-if="r.inconsistency" class="item-warning">{{ r.inconsistency }}</p>
						</div>
					</div>
				</section>

				<!-- Categories -->
				<section v-if="categoryCount > 0" class="review-section">
					<h3>Categories</h3>
					<div class="review-list">
						<div
							v-for="(c, i) in payload.categories"
							:key="i"
							class="review-item"
							:class="{ ignored: getDecision('category', i) === 'ignore' }"
						>
							<div class="item-header">
								<div class="item-info">
									<span class="item-name">{{ c.name }}</span>
									<span class="tag">{{ Math.round((c.confidence || 0) * 100) }}%</span>
								</div>
								<button
									class="toggle-btn"
									:class="{ active: getDecision('category', i) === 'create' }"
									@click="toggleDecision('category', i)"
								>
									{{ getDecision('category', i) === 'create' ? 'Ingest' : 'Ignore' }}
								</button>
							</div>
						</div>
					</div>
				</section>
			</div>

			<div class="modal-footer">
				<button class="btn btn-secondary" @click="onDiscard">Discard All</button>
				<button class="btn btn-primary" @click="onConfirm">Ingest Selected</button>
			</div>
		</div>
	</div>
</template>

<style scoped>
.modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 1000;
	padding: 24px;
}

.modal {
	width: 100%;
	max-width: 720px;
	max-height: 85vh;
	display: flex;
	flex-direction: column;
	padding: 0;
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20px 24px;
	border-bottom: 1px solid var(--border-light);
}

.modal-header h2 {
	margin: 0;
	font-size: 18px;
}

.btn-close {
	background: none;
	border: none;
	font-size: 24px;
	color: var(--text-muted);
	cursor: pointer;
	padding: 0 4px;
}

.modal-body {
	flex: 1;
	overflow-y: auto;
	padding: 20px 24px;
}

.modal-footer {
	display: flex;
	justify-content: flex-end;
	gap: 12px;
	padding: 16px 24px;
	border-top: 1px solid var(--border-light);
}

.review-section {
	margin-bottom: 20px;
}

.review-section h3 {
	font-size: 14px;
	text-transform: uppercase;
	letter-spacing: 0.5px;
	color: var(--text-secondary);
	margin: 0 0 12px;
}

.summary-text {
	font-size: 14px;
	line-height: 1.6;
	color: var(--text-primary);
	margin: 0;
	padding: 12px;
	background: var(--bg-secondary);
	border-radius: var(--radius);
}

.stats-bar {
	display: flex;
	gap: 16px;
	margin-bottom: 16px;
	flex-wrap: wrap;
}

.stat {
	font-size: 13px;
	color: var(--text-secondary);
	padding: 4px 10px;
	background: var(--bg-secondary);
	border-radius: 12px;
}

.stat-warn {
	background: #fff3cd;
	color: #856404;
}

.select-all-bar {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 16px;
	padding-bottom: 12px;
	border-bottom: 1px solid var(--border-light);
}

.select-label {
	font-size: 13px;
	color: var(--text-secondary);
}

.btn-sm {
	padding: 4px 10px;
	font-size: 12px;
}

.review-list {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.review-item {
	padding: 12px;
	border-radius: var(--radius);
	border: 1px solid var(--border-light);
	background: var(--bg-card);
	transition: all 0.15s ease;
}

.review-item.ignored {
	opacity: 0.5;
	background: var(--bg-secondary);
}

.review-item.warn {
	border-color: var(--warning);
	background: #fffdf5;
}

.item-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
}

.item-info {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

.item-name {
	font-weight: 600;
	font-size: 14px;
}

.relation-arrow {
	color: var(--text-muted);
}

.item-desc {
	font-size: 13px;
	color: var(--text-secondary);
	margin: 6px 0 0;
	line-height: 1.4;
}

.item-warning {
	font-size: 12px;
	color: #856404;
	margin: 4px 0 0;
	font-style: italic;
}

.item-existing {
	font-size: 12px;
	color: var(--text-muted);
	margin: 4px 0 0;
}

.toggle-btn {
	padding: 4px 12px;
	border-radius: 12px;
	border: 1px solid var(--border);
	background: var(--bg-card);
	font-size: 12px;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.15s ease;
}

.toggle-btn.active {
	background: var(--accent-light);
	color: var(--accent);
	border-color: var(--accent);
}

.toggle-btn:not(.active) {
	background: var(--bg-secondary);
	color: var(--text-muted);
}
</style>
