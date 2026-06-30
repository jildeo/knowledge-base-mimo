<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();

const navItems = [
	{ path: '/', label: 'Dashboard', icon: '&#9632;' },
	{ path: '/documents', label: 'Documents', icon: '&#9783;' },
	{ path: '/graph', label: 'Knowledge Graph', icon: '&#9673;' },
	{ path: '/search', label: 'Search', icon: '&#8981;' },
	{ path: '/chat', label: 'Chat', icon: '&#9993;' },
];
</script>

<template>
	<nav class="sidebar">
		<div class="sidebar-header">
			<h1 class="logo">KB</h1>
		</div>
		<ul class="nav-list">
			<li v-for="item in navItems" :key="item.path">
				<router-link
					:to="item.path"
					class="nav-link"
					:class="{ active: route.path === item.path }"
				>
					<span class="nav-icon" v-html="item.icon"></span>
					<span class="nav-label">{{ item.label }}</span>
				</router-link>
			</li>
		</ul>
	</nav>
</template>

<style scoped>
.sidebar {
	width: var(--sidebar-width);
	background: var(--bg-card);
	border-right: 1px solid var(--border-light);
	display: flex;
	flex-direction: column;
	flex-shrink: 0;
}

.sidebar-header {
	padding: 20px;
	border-bottom: 1px solid var(--border-light);
}

.logo {
	font-size: 20px;
	font-weight: 700;
	color: var(--accent);
	margin: 0;
}

.nav-list {
	list-style: none;
	padding: 12px 8px;
	margin: 0;
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.nav-link {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 10px 12px;
	border-radius: var(--radius);
	color: var(--text-secondary);
	text-decoration: none;
	font-size: 14px;
	font-weight: 500;
	transition: all 0.15s ease;
}

.nav-link:hover {
	background: var(--bg-hover);
	color: var(--text-primary);
}

.nav-link.active {
	background: var(--accent-light);
	color: var(--accent);
}

.nav-icon {
	font-size: 18px;
	width: 24px;
	text-align: center;
}
</style>
