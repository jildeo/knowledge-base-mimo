import { createRouter, createWebHistory } from 'vue-router';

const routes = [
	{
		path: '/',
		name: 'dashboard',
		component: () => import('../views/dashboard-view.vue'),
	},
	{
		path: '/documents',
		name: 'documents',
		component: () => import('../views/documents-view.vue'),
	},
	{
		path: '/graph',
		name: 'graph',
		component: () => import('../views/graph-view.vue'),
	},
	{
		path: '/search',
		name: 'search',
		component: () => import('../views/search-view.vue'),
	},
	{
		path: '/chat',
		name: 'chat',
		component: () => import('../views/chat-view.vue'),
	},
];

const router = createRouter({
	history: createWebHistory(),
	routes,
});

export default router;
