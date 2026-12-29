const Task = require('../models/Task');
const { recomputeGoalProgress } = require('../utils/goalProgress');

// Helper to update goal progress when tasks change
async function updateGoalProgress(goalId) {
  if (!goalId) return;
  await recomputeGoalProgress(goalId);
}

// @desc    Get all tasks for user
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).populate('goal', 'title category').sort({ dueDate: 1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
  try {
    const { goal, title, description, startDate, dueDate, scheduledTime, expectedDurationMinutes, priority, recurrence, status, reminderTime } = req.body;

    if (!title || !startDate || !dueDate) {
      return res.status(400).json({ message: 'Please add required task fields' });
    }

    const task = await Task.create({
      user: req.user._id,
      goal: goal || null,
      title,
      description,
      startDate,
      dueDate,
      scheduledTime,
      expectedDurationMinutes: expectedDurationMinutes || 60,
      priority: priority || 'Medium',
      recurrence: recurrence || 'None',
      status: status || 'Pending',
      reminderTime
    });

    if (goal) {
      await updateGoalProgress(goal);
    }

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const previousGoalId = task.goal ? task.goal.toString() : null;
    const updates = { ...req.body };

    if ('goal' in updates) {
      if (!updates.goal) {
        updates.goal = null;
      } else if (typeof updates.goal === 'object' && updates.goal._id) {
        updates.goal = updates.goal._id;
      }
    }

    if ('reminderTime' in updates && !updates.reminderTime) {
      updates.reminderTime = null;
    }

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('goal', 'title category');

    const newGoalId = updatedTask.goal ? (updatedTask.goal._id || updatedTask.goal).toString() : null;

    if (previousGoalId && previousGoalId !== newGoalId) {
      await updateGoalProgress(previousGoalId);
    }
    if (newGoalId) {
      await updateGoalProgress(newGoalId);
    }

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const goalId = task.goal;
    await task.deleteOne();

    if (goalId) {
      await updateGoalProgress(goalId);
    }

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reschedule all overdue/missed incomplete tasks to tomorrow
// @route   POST /api/tasks/reschedule-missed
// @access  Private
const rescheduleMissedTasks = async (req, res) => {
  try {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(12, 0, 0, 0);

    const result = await Task.updateMany(
      {
        user: req.user._id,
        status: { $ne: 'Completed' },
        $or: [{ status: 'Missed' }, { dueDate: { $lt: now } }],
      },
      {
        $set: { dueDate: tomorrow, status: 'Pending' },
      }
    );

    res.json({ updatedCount: result.modifiedCount || 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  rescheduleMissedTasks,
};
