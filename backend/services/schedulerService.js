'use strict';
const cron = require('node-cron');
const { v4: uuidv4 } = require('uuid');

// In-memory store (replace with DB in production)
const schedules = {};
const cronJobs  = {};

function validateCron(expr) {
  if (!cron.validate(expr)) throw new Error(`Invalid cron expression: "${expr}"`);
}

function createSchedule({ flowId, flowName = 'Unknown', cronExpression, label = '' }) {
  validateCron(cronExpression);

  const id  = uuidv4();
  const rec = {
    id,
    flowId,
    flowName,
    cronExpression,
    label   : label || cronExpression,
    active  : true,
    runCount: 0,
    lastRun : null,
    createdAt: new Date().toISOString(),
  };
  schedules[id] = rec;

  const job = cron.schedule(cronExpression, () => {
    rec.runCount++;
    rec.lastRun = new Date().toISOString();
    console.log(`[Scheduler] ⏰ Run #${rec.runCount} → flow: "${rec.flowName}" (${id})`);
    // In production: call flowEngine.execute(flow) here
  });

  cronJobs[id] = job;
  return rec;
}

function getAllSchedules() { return Object.values(schedules); }

function getSchedule(id) { return schedules[id] || null; }

function deleteSchedule(id) {
  if (!schedules[id]) return false;
  cronJobs[id]?.destroy();
  delete cronJobs[id];
  delete schedules[id];
  return true;
}

function toggleSchedule(id) {
  const rec = schedules[id];
  if (!rec) return null;
  const job = cronJobs[id];
  if (rec.active) { job?.stop(); rec.active = false; }
  else            { job?.start(); rec.active = true; }
  return rec;
}

module.exports = { createSchedule, getAllSchedules, getSchedule, deleteSchedule, toggleSchedule };
