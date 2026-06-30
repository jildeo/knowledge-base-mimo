<script setup>
import { ref, onMounted } from 'vue';
import PageHeader from '../components/layout/page-header.vue';
import StatCard from '../components/shared/stat-card.vue';
import api from '../api/client.js';

const stats = ref({ documents: 0, concepts: 0, relations: 0, analyses: 0 });
const loading = ref(true);

onMounted(async () => {
	try {
		stats.value = await api.get('/dashboard/stats');
	} catch (e) {
		console.error('Failed to load stats:', e);
	} finally {
		loading.value = false;
	}
});
</script>

<template>
	<div class="dashboard">
		<PageHeader title="Dashboard" description="Overview of your knowledge base" />

		<div v-if="loading" class="empty-state">
			<div class="loading-spinner" style="margin: 0 auto;"></div>
		</div>

		<div v-else class="stats-grid">
			<StatCard label="Documents" :value="stats.documents" icon="&#9783;" />
			<StatCard label="Concepts" :value="stats.concepts" icon="&#9673;" />
			<StatCard label="Relations" :value="stats.relations" icon="&#8596;" />
			<StatCard label="Analyses" :value="stats.analyses" icon="&#9881;" />
		</div>
	</div>
</template>

<style scoped>
.stats-grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
	gap: 16px;
}
</style>
