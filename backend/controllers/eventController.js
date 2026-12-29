const PersonalEvent = require('../models/PersonalEvent');

// @desc    Get all events
// @route   GET /api/events
// @access  Private
const getEvents = async (req, res) => {
  try {
    const events = await PersonalEvent.find({ user: req.user._id });
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create event
// @route   POST /api/events
// @access  Private
const createEvent = async (req, res) => {
  try {
    const { title, description, startDate, endDate, allDay, category } = req.body;
    const event = await PersonalEvent.create({
      user: req.user._id, title, description, startDate, endDate, allDay, category
    });
    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getEvents, createEvent };
