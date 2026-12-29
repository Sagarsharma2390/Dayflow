const Goal = require('../models/Goal');
const Task = require('../models/Task');

// Recompute a goal's progress and status from its linked tasks.
// progress = (completed tasks / total tasks) * 100
async function recomputeGoalProgress(goalId) {
  if (!goalId) return;
  const tasks = await Task.find({ goal: goalId });
  if (tasks.length === 0) {
    await Goal.findByIdAndUpdate(goalId, { progress: 0, status: 'Pending' });
    return;
  }
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const progress = Math.round((completed / tasks.length) * 100);
  let status = 'Pending';
  if (progress === 100) status = 'Completed';
  else if (progress > 0) status = 'In Progress';
  await Goal.findByIdAndUpdate(goalId, { progress, status });
}

module.exports = { recomputeGoalProgress };