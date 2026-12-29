const AcademicResult = require('../models/AcademicResult');

// @desc    Get all academic results for user
// @route   GET /api/results
// @access  Private
const getResults = async (req, res) => {
  try {
    const results = await AcademicResult.find({ user: req.user._id }).sort({ examinationDate: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create academic result
// @route   POST /api/results
// @access  Private
const createResult = async (req, res) => {
  try {
    const { academicYear, semester, subjectName, maximumMarks, marksObtained, examinationDate } = req.body;

    if (!academicYear || !semester || !subjectName || maximumMarks === undefined || marksObtained === undefined || !examinationDate) {
      return res.status(400).json({ message: 'Please add required result fields' });
    }

    if (Number(marksObtained) > Number(maximumMarks)) {
      return res.status(400).json({ message: 'Marks obtained cannot exceed maximum marks' });
    }

    const result = await AcademicResult.create({
      user: req.user._id,
      academicYear,
      semester,
      subjectName,
      maximumMarks,
      marksObtained,
      examinationDate
    });

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update academic result
// @route   PUT /api/results/:id
// @access  Private
const updateResult = async (req, res) => {
  try {
    const result = await AcademicResult.findById(req.params.id);

    if (!result) {
      return res.status(404).json({ message: 'Result not found' });
    }

    if (result.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    const nextMarksObtained =
      req.body.marksObtained !== undefined ? Number(req.body.marksObtained) : result.marksObtained;
    const nextMaxMarks =
      req.body.maximumMarks !== undefined ? Number(req.body.maximumMarks) : result.maximumMarks;

    if (nextMarksObtained > nextMaxMarks) {
      return res.status(400).json({ message: 'Marks obtained cannot exceed maximum marks' });
    }

    const updatedResult = await AcademicResult.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json(updatedResult);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete academic result
// @route   DELETE /api/results/:id
// @access  Private
const deleteResult = async (req, res) => {
  try {
    const result = await AcademicResult.findById(req.params.id);

    if (!result) {
      return res.status(404).json({ message: 'Result not found' });
    }

    if (result.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await result.deleteOne();

    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getResults,
  createResult,
  updateResult,
  deleteResult,
};
