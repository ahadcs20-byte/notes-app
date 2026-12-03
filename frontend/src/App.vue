<script setup>
import { ref, onMounted } from 'vue'

const notes = ref([])
const loading = ref(true)
const error = ref('')

async function loadNotes() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch('/api/notes')
    if (!res.ok) throw new Error('Failed to load notes')
    notes.value = await res.json()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(loadNotes)
</script>

<template>
  <main class="container">
    <h1>Notes</h1>

    <p v-if="loading">Loading...</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <p v-else-if="notes.length === 0">No notes yet.</p>

    <ul v-else class="notes">
      <li v-for="note in notes" :key="note.id" class="note">
        <h2>{{ note.title }}</h2>
        <p>{{ note.content }}</p>
      </li>
    </ul>
  </main>
</template>
