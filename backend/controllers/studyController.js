const StudySession = require('../models/StudySession');

// @desc    Get all study sessions for user
// @route   GET /api/study-sessions
// @access  Private
const getStudySessions = async (req, res) => {
  try {
    const sessions = await StudySession.find({ user: req.user._id }).populate('goal', 'title').sort({ startTime: -1 });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create study session
// @route   POST /api/study-sessions
// @access  Private
const createStudySession = async (req, res) => {
  try {
    const { goal, subject, startTime, endTime, durationMinutes, notes } = req.body;

    if (!subject || !startTime || !endTime || durationMinutes === undefined) {
      return res.status(400).json({ message: 'Please add required study session fields' });
    }

    const session = await StudySession.create({
      user: req.user._id,
      goal: goal || null,
      subject,
      startTime,
      endTime,
      durationMinutes,
      notes
    });

    res.status(201).json(session);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete study session
// @route   DELETE /api/study-sessions/:id
// @access  Private
const deleteStudySession = async (req, res) => {
  try {
    const session = await StudySession.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ message: 'Study session not found' });
    }

    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await session.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getStudySessions,
  createStudySession,
  deleteStudySession,
};
