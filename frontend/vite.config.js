import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
	plugins: [vue()],
	server: {
		port: 5472,
		proxy: {
			'/api': {
				target: 'http://localhost:5471',
				changeOrigin: true,
			},
		},
	},
});
