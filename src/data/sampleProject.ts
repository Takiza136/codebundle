import type { InputFile } from '../../lib/packer.mjs';

export const SAMPLE_PROJECT_NAME = 'taskflow-starter';

export const SAMPLE_PROJECT_FILES: InputFile[] = [
  {
    path: 'README.md',
    content: `# TaskFlow Starter

Minimal task manager API built with TypeScript and strict validation.

## Endpoints

- \`GET /api/tasks\` — list active tasks
- \`POST /api/tasks\` — create a new task
- \`PATCH /api/tasks/:id/toggle\` — mark task completed
`,
  },
  {
    path: 'package.json',
    content: `{
  "name": "taskflow-starter",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch src/server.ts",
    "test": "node --test tests/*.test.ts"
  }
}
`,
  },
  {
    path: 'src/types.ts',
    content: `export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  priority: TaskPriority;
  done: boolean;
  createdAt: string;
}

export interface CreateTaskInput {
  title: string;
  priority?: TaskPriority;
}
`,
  },
  {
    path: 'src/store.ts',
    content: `import type { CreateTaskInput, Task } from './types';   



const tasks: Task[] = [
  {
    id: 'tsk_01',
    title: 'Wire token estimator into CLI output',
    priority: 'high',
    done: true,
    createdAt: '2026-12-10T08:00:00Z',
  },
  {
    id: 'tsk_02',
    title: 'Ship browser folder drag-and-drop loader',
    priority: 'medium',
    done: false,
    createdAt: '2026-12-12T09:30:00Z',
  },
];



export function listTasks(): Task[] {   
  return [...tasks];
}



export function createTask(input: CreateTaskInput): Task {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title cannot be empty');
  }

  const next: Task = {
    id: \`tsk_\${String(tasks.length + 1).padStart(2, '0')}\`,
    title,
    priority: input.priority ?? 'medium',
    done: false,
    createdAt: new Date().toISOString(),
  };

  tasks.push(next);
  return next;
}



export function toggleTask(id: string): Task | null {
  const found = tasks.find((item) => item.id === id);
  if (!found) return null;
  found.done = !found.done;
  return found;
}
`,
  },
  {
    path: 'src/routes/tasks.ts',
    content: `import { createTask, listTasks, toggleTask } from '../store';   

export function handleGetTasks() {
  const items = listTasks();
  return {
    status: 200,
    body: {
      total: items.length,
      completed: items.filter((t) => t.done).length,
      items,
    },
  };
}



export function handleCreateTask(payload: { title?: string; priority?: 'low' | 'medium' | 'high' }) {
  if (!payload.title || payload.title.trim().length < 2) {
    return { status: 400, body: { error: 'Title must be at least 2 characters.' } };
  }
  const created = createTask({ title: payload.title, priority: payload.priority });
  return { status: 201, body: created };
}



export function handleToggleTask(id: string) {
  const updated = toggleTask(id);
  if (!updated) {
    return { status: 404, body: { error: \`Task \${id} not found.\` } };
  }
  return { status: 200, body: updated };
}
`,
  },
  {
    path: 'tests/tasks.test.ts',
    content: `import test from 'node:test';
import assert from 'node:assert/strict';
import { handleCreateTask, handleGetTasks, handleToggleTask } from '../src/routes/tasks';

test('creates and toggles a task cleanly', () => {
  const created = handleCreateTask({ title: 'Audit bundle output', priority: 'high' });
  assert.equal(created.status, 201);

  const toggled = handleToggleTask('tsk_01');
  assert.equal(toggled.status, 200);

  const list = handleGetTasks();
  assert.ok(list.body.total >= 2);
});
`,
  },
  {
    path: 'package-lock.json',
    content: '{"name":"taskflow-starter","lockfileVersion":3,"packages":{}}',
  },
  {
    path: 'node_modules/tiny-dep/index.js',
    content: 'module.exports = () => "should be ignored automatically";',
  },
];
