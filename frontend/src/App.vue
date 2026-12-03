<script setup>
import { ref, onMounted } from 'vue'

const notes = ref([])
const loading = ref(true)
const error = ref('')

const title = ref('')
const content = ref('')
const editingId = ref(null)
const saving = ref(false)

// One helper for every API call: sends JSON, throws a readable error on failure
async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })

  if (!res.ok) {
    let message = 'Request failed'
    try {
      const data = await res.json()
      if (data.error) message = data.error
    } catch {
      // response had no JSON body, keep the default message
    }
    throw new Error(message)
  }

  return res.status === 204 ? null : res.json()
}

async function loadNotes() {
  try {
    notes.value = await request('/api/notes')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function resetForm() {
  title.value = ''
  content.value = ''
  editingId.value = null
}

function startEdit(note) {
  editingId.value = note.id
  title.value = note.title
  content.value = note.content
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function saveNote() {
  error.value = ''

  if (!title.value.trim()) {
    error.value = 'Title is required'
    return
  }

  saving.value = true
  try {
    const body = JSON.stringify({ title: title.value, content: content.value })

    if (editingId.value === null) {
      await request('/api/notes', { method: 'POST', body })
    } else {
      await request(`/api/notes/${editingId.value}`, { method: 'PUT', body })
    }

    resetForm()
    await loadNotes()
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}

async function deleteNote(note) {
  if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) return

  error.value = ''
  try {
    await request(`/api/notes/${note.id}`, { method: 'DELETE' })
    if (editingId.value === note.id) resetForm()
    await loadNotes()
  } catch (e) {
    error.value = e.message
  }
}

onMounted(loadNotes)
</script>

<template>
  <main class="container">
    <h1>Notes</h1>

    <form class="form" @submit.prevent="saveNote">
      <h2>{{ editingId === null ? 'New note' : 'Edit note' }}</h2>

      <label>
        Title
        <input v-model="title" type="text" placeholder="Note title" />
      </label>

      <label>
        Content
        <textarea v-model="content" rows="4" placeholder="Write something..."></textarea>
      </label>

      <div class="actions">
        <button type="submit" :disabled="saving">
          {{ saving ? 'Saving...' : editingId === null ? 'Add note' : 'Save changes' }}
        </button>
        <button v-if="editingId !== null" type="button" class="secondary" @click="resetForm">
          Cancel
        </button>
      </div>
    </form>

    <p v-if="error" class="error">{{ error }}</p>

    <p v-if="loading">Loading...</p>
    <p v-else-if="notes.length === 0">No notes yet. Add your first one above.</p>

    <ul v-else class="notes">
      <li v-for="note in notes" :key="note.id" class="note">
        <h2>{{ note.title }}</h2>
        <p>{{ note.content }}</p>
        <div class="actions">
          <button type="button" class="secondary" @click="startEdit(note)">Edit</button>
          <button type="button" class="danger" @click="deleteNote(note)">Delete</button>
        </div>
      </li>
    </ul>
  </main>
</template>
