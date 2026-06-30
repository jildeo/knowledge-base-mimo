<script setup>
import { ref } from 'vue';
import PageHeader from '../components/layout/page-header.vue';
import api from '../api/client.js';

const query = ref('');
const results = ref([]);
const searching = ref(false);
const searched = ref(false);

async function search() {
	if (!query.value.trim()) return;
	searching.value = true;
	searched.value = true;
	try {
		const data = await api.get(`/search?q=${encodeURIComponent(query.value)}`);
		results.value = data.results;
	} catch (e) {
		console.error('Search failed:', e);
	} finally {
		searching.value = false;
	}
}
</script>

<template>
	<div class="search">
		<PageHeader title="Search" description="Search across documents, concepts, and chunks" />

		<div class="search-bar card">
			<input
				v-model="query"
				type="text"
				placeholder="Search your knowledge base..."
				class="search-input"
				@keydown.enter="search"
			/>
			<button class="btn btn-primary" @click="search" :disabled="searching">
				{{ searching ? 'Searching...' : 'Search' }}
			</button>
		</div>

		<div v-if="searching" class="empty-state">
			<div class="loading-spinner" style="margin: 0 auto;"></div>
		</div>

		<div v-else-if="searched && results.length === 0" class="empty-state">
			<p>No results found for "{{ query }}"</p>
		</div>

		<div v-else-if="results.length > 0" class="search-results">
			<div v-for="result in results" :key="result.id" class="result-card card">
				<h3>{{ result.title || result.name || result.filename }}</h3>
				<p>{{ result.description || result.content?.substring(0, 200) }}</p>
			</div>
		</div>
	</div>
</template>

<style scoped>
.search-bar {
	display: flex;
	gap: 12px;
	margin-bottom: 24px;
}

.search-input {
	flex: 1;
	padding: 12px 16px;
	font-size: 15px;
}

.search-results {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.result-card h3 {
	margin: 0 0 8px;
	font-size: 16px;
}

.result-card p {
	margin: 0;
	font-size: 14px;
	color: var(--text-secondary);
}
</style>
