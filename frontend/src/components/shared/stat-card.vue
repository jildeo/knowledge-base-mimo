<script setup>
defineProps({
	label: { type: String, required: true },
	value: { type: [Number, String], default: 0 },
	icon: { type: String, default: '' },
});
</script>

<template>
	<div class="stat-card card">
		<div class="stat-icon" v-if="icon" v-html="icon"></div>
		<div class="stat-value">{{ value }}</div>
		<div class="stat-label">{{ label }}</div>
	</div>
</template>

<style scoped>
.stat-card {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8px;
	padding: 24px 16px;
	text-align: center;
}

.stat-icon {
	font-size: 24px;
	color: var(--accent);
}

.stat-value {
	font-size: 32px;
	font-weight: 700;
	color: var(--text-primary);
}

.stat-label {
	font-size: 13px;
	color: var(--text-secondary);
	text-transform: uppercase;
	letter-spacing: 0.5px;
}
</style>
