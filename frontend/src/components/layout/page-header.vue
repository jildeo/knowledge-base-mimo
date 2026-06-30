<script setup>
defineProps({
	title: { type: String, required: true },
	description: { type: String, default: '' },
});
</script>

<template>
	<div class="page-header">
		<div>
			<h1 class="page-title">{{ title }}</h1>
			<p v-if="description" class="page-description">{{ description }}</p>
		</div>
		<div class="page-actions">
			<slot name="actions" />
		</div>
	</div>
</template>

<style scoped>
.page-header {
	display: flex;
	justify-content: space-between;
	align-items: flex-start;
	margin-bottom: 24px;
}

.page-title {
	font-size: 24px;
	font-weight: 700;
	margin: 0;
	color: var(--text-primary);
}

.page-description {
	font-size: 14px;
	color: var(--text-secondary);
	margin: 4px 0 0;
}

.page-actions {
	display: flex;
	gap: 8px;
}
</style>
