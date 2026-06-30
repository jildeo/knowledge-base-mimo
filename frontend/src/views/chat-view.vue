<script setup>
import { ref, nextTick } from 'vue';
import PageHeader from '../components/layout/page-header.vue';
import api from '../api/client.js';

const messages = ref([]);
const input = ref('');
const sending = ref(false);

async function sendMessage() {
	const text = input.value.trim();
	if (!text) return;

	messages.value.push({ role: 'user', content: text });
	input.value = '';
	sending.value = true;

	try {
		const data = await api.post('/chat', { message: text });
		messages.value.push({ role: 'assistant', content: data.message, sources: data.sources });
	} catch (e) {
		messages.value.push({ role: 'assistant', content: 'Sorry, something went wrong.' });
	} finally {
		sending.value = false;
		await nextTick();
	}
}
</script>

<template>
	<div class="chat">
		<PageHeader title="Chat" description="Ask questions about your knowledge base" />

		<div class="chat-container card">
			<div class="messages" v-if="messages.length > 0">
				<div v-for="(msg, i) in messages" :key="i" class="message" :class="msg.role">
					<div class="message-content">{{ msg.content }}</div>
					<div v-if="msg.sources?.length" class="message-sources">
						<span v-for="s in msg.sources" :key="s" class="tag">{{ s }}</span>
					</div>
				</div>
			</div>
			<div v-else class="empty-state">
				<p>Ask a question about your documents</p>
			</div>

			<div class="chat-input">
				<input
					v-model="input"
					type="text"
					placeholder="Type your question..."
					@keydown.enter="sendMessage"
					:disabled="sending"
				/>
				<button class="btn btn-primary" @click="sendMessage" :disabled="sending || !input.trim()">
					Send
				</button>
			</div>
		</div>
	</div>
</template>

<style scoped>
.chat-container {
	display: flex;
	flex-direction: column;
	height: calc(100vh - var(--header-height) - 140px);
}

.messages {
	flex: 1;
	overflow-y: auto;
	padding: 16px;
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.message {
	max-width: 80%;
	padding: 12px 16px;
	border-radius: var(--radius-lg);
	font-size: 14px;
	line-height: 1.5;
}

.message.user {
	align-self: flex-end;
	background: var(--accent);
	color: white;
	border-bottom-right-radius: 4px;
}

.message.assistant {
	align-self: flex-start;
	background: var(--bg-secondary);
	border-bottom-left-radius: 4px;
}

.message-sources {
	margin-top: 8px;
	display: flex;
	gap: 4px;
	flex-wrap: wrap;
}

.chat-input {
	display: flex;
	gap: 12px;
	padding: 16px;
	border-top: 1px solid var(--border-light);
}

.chat-input input {
	flex: 1;
}
</style>
