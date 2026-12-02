// Gibt alle Aufgaben als JSON aus (für tools/verify_tasks.py)
import { TASKS } from "../data/tasks/index.js";
process.stdout.write(JSON.stringify(TASKS, null, 1));
