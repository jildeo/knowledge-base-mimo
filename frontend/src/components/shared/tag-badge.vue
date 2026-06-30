<script setup>
defineProps({
	label: { type: String, required: true },
	variant: { type: String, default: 'default' },
});
</script>

<template>
	<span class="tag" :class="`tag-${variant}`">{{ label }}</span>
</template>

<style scoped>
.tag-default {
	background: var(--accent-light);
	color: var(--accent);
}

.tag-success {
	background: #d4edda;
	color: #155724;
}

.tag-warning {
	background: #fff3cd;
	color: #856404;
}

.tag-danger {
	background: #f8d7da;
	color: #721c24;
}
</style>
