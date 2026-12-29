const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const { sendPushToUser } = require('../utils/webPush');

// Check monthly spend against user's budget and trigger 80% / 100% alert once per month
const checkBudgetThreshold = async (user) => {
  const budget = Number(user?.monthlyBudget) || 0;
  if (budget <= 0) return;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const monthExpenses = await Expense.find({
    user: user._id,
    date: { $gte: monthStart },
  }).select('amount');

  const spent = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const pct = (spent / budget) * 100;

  let threshold = null;
  if (pct >= 100) threshold = 100;
  else if (pct >= 80) threshold = 80;

  if (!threshold) return;

  const title =
    threshold === 100
      ? `Budget Exceeded (${monthLabel})`
      : `Budget Alert: ${Math.round(pct)}% Used (${monthLabel})`;

  const alreadySent = await Notification.findOne({
    user: user._id,
    type: 'Expense Alert',
    title,
    createdAt: { $gte: monthStart },
  });
  if (alreadySent) return;

  const message =
    threshold === 100
      ? `You have spent $${spent.toFixed(2)} of your $${budget.toFixed(2)} monthly budget.`
      : `You have spent $${spent.toFixed(2)} (${Math.round(pct)}%) of your $${budget.toFixed(2)} monthly budget.`;

  await Notification.create({
    user: user._id,
    title,
    message,
    type: 'Expense Alert',
    read: false,
  });

  await sendPushToUser(user._id, {
    title,
    body: message,
    url: '/expenses',
    tag: `budget-${threshold}-${monthStart.toISOString().slice(0, 7)}`,
  }).catch(() => {});
};

// @desc    Get all expenses for user
// @route   GET /api/expenses
// @access  Private
const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ user: req.user._id }).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create expense
// @route   POST /api/expenses
// @access  Private
const createExpense = async (req, res) => {
  try {
    const { title, amount, category, date, paymentMethod, description } = req.body;

    if (!title || amount === undefined || !category) {
      return res.status(400).json({ message: 'Please add required expense fields' });
    }

    const expense = await Expense.create({
      user: req.user._id,
      title,
      amount,
      category,
      date: date || Date.now(),
      paymentMethod: paymentMethod || 'UPI',
      description
    });

    await checkBudgetThreshold(req.user);

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private
const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const updatedExpense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(updatedExpense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await expense.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
};
