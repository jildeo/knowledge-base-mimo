<script setup>
import { ref, onMounted } from 'vue';
import PageHeader from '../components/layout/page-header.vue';
import api from '../api/client.js';

const graphData = ref({ nodes: [], edges: [] });
const loading = ref(true);

onMounted(async () => {
	try {
		graphData.value = await api.get('/graph');
	} catch (e) {
		console.error('Failed to load graph:', e);
	} finally {
		loading.value = false;
	}
});
</script>

<template>
	<div class="graph">
		<PageHeader title="Knowledge Graph" description="Visualize relationships between concepts" />

		<div v-if="loading" class="empty-state">
			<div class="loading-spinner" style="margin: 0 auto;"></div>
		</div>

		<div v-else-if="graphData.nodes.length === 0" class="empty-state">
			<p>No concepts yet. Upload and analyze documents to build the knowledge graph.</p>
		</div>

		<div v-else class="graph-canvas card">
			<p>Graph visualization with {{ graphData.nodes.length }} nodes and {{ graphData.edges.length }} edges</p>
		</div>
	</div>
</template>

<style scoped>
.graph-canvas {
	min-height: 500px;
	display: flex;
	align-items: center;
	justify-content: center;
}
</style>
