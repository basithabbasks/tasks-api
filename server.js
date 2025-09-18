// server.js
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors()); // allow frontend access
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');
const ALLOWED_PRIORITIES = ['low','medium','high','urgent'];

// Helper: read tasks (auto-create file if missing/corrupt)
async function readTasks() {
  try {
    const content = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) throw new Error('Invalid format');
    return parsed;
  } catch (err) {
    // create data dir and empty file
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
    return [];
  }
}

async function writeTasks(tasks) {
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf8');
}

// GET /api/tasks
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await readTasks();
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to read tasks' });
  }
});

// POST /api/tasks
app.post('/api/tasks', async (req, res) => {
  try {
    const { title, description = '', priority } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!priority || !ALLOWED_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: `Priority must be one of: ${ALLOWED_PRIORITIES.join(', ')}` });
    }

    const tasks = await readTasks();
    const task = {
      taskId: 'TASK-' + Date.now(),
      title: title.trim(),
      description: description,
      priority,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    tasks.push(task);
    await writeTasks(tasks);
    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save task' });
  }
});

// simple root route for quick health check
app.get('/', (req, res) => res.send('TaskFlow API running'));

// 404
app.use((req, res) => res.status(404).json({ error: 'Not Found' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
