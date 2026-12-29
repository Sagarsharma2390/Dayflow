const Goal = require('../models/Goal');
const Task = require('../models/Task');
const { recomputeGoalProgress } = require('../utils/goalProgress');

// @desc    Get all goals for user (with task counts)
// @route   GET /api/goals
// @access  Private
const getGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({ createdAt: -1 });

    const goalsWithCounts = await Promise.all(
      goals.map(async (goal) => {
        const totalTasks = await Task.countDocuments({ goal: goal._id });
        const completedTasks = await Task.countDocuments({
          goal: goal._id,
          status: 'Completed',
        });
        return {
          ...goal.toObject(),
          taskCount: totalTasks,
          completedTaskCount: completedTasks,
        };
      })
    );

    res.json(goalsWithCounts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create goal
// @route   POST /api/goals
// @access  Private
const createGoal = async (req, res) => {
  try {
    const { title, description, category, startDate, targetDate, duration, priority, status } = req.body;

    if (!title || !startDate || !targetDate || !category) {
      return res.status(400).json({ message: 'Please add required fields' });
    }

    const goal = await Goal.create({
      user: req.user._id,
      title,
      description,
      category,
      startDate,
      targetDate,
      duration: duration || 'Custom',
      priority: priority || 'Medium',
      status: status || 'Pending',
      progress: 0
    });

    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update goal
// @route   PUT /api/goals/:id
// @access  Private
const updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (goal.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const updatedGoal = await Goal.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(updatedGoal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete goal (also removes linked tasks)
// @route   DELETE /api/goals/:id
// @access  Private
const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (goal.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await Task.deleteMany({ goal: goal._id });
    await goal.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Recompute progress for a goal from linked tasks
// @route   POST /api/goals/:id/recompute-progress
// @access  Private
const recomputeProgress = async (req, res) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (goal.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await recomputeGoalProgress(req.params.id);
    const updatedGoal = await Goal.findById(req.params.id);
    res.json(updatedGoal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  recomputeProgress,
};