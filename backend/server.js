const path = require('path');
const express = require('express');
const Database = require('better-sqlite3');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const db = new Database(process.env.DB_PATH || path.join(__dirname, 'notes.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

// Read all notes
app.get('/api/notes', (req, res) => {
  const notes = db.prepare('SELECT * FROM notes ORDER BY id DESC').all();
  res.json(notes);
});

// Create a note
app.post('/api/notes', (req, res) => {
  const body = req.body ?? {};
  const title = String(body.title ?? '').trim();
  const content = String(body.content ?? '').trim();

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const result = db
    .prepare('INSERT INTO notes (title, content) VALUES (?, ?)')
    .run(title, content);
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(note);
});

// Update a note
app.put('/api/notes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const body = req.body ?? {};
  const title = String(body.title ?? '').trim();
  const content = String(body.content ?? '').trim();

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const result = db
    .prepare('UPDATE notes SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title, content, id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
  res.json(note);
});

// Delete a note
app.delete('/api/notes/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  const result = db.prepare('DELETE FROM notes WHERE id = ?').run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  res.status(204).end();
});

// Serve the built Vue app
app.use(express.static(path.join(__dirname, '..', 'frontend', 'dist')));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
