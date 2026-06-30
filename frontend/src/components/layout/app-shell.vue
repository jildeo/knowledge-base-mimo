<script setup>
import SidebarNav from './sidebar-nav.vue';
</script>

<template>
	<div class="app-shell">
		<SidebarNav />
		<main class="main-content">
			<router-view />
		</main>
	</div>
</template>

<style scoped>
.app-shell {
	display: flex;
	height: 100vh;
	overflow: hidden;
}

.main-content {
	flex: 1;
	overflow-y: auto;
	padding: 24px 32px;
	background: var(--bg-primary);
}
</style>
