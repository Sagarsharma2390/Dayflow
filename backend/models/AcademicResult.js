const mongoose = require('mongoose');

const academicResultSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  academicYear: { type: String, required: true },
  semester: { type: String, required: true },
  subjectName: { type: String, required: true },
  maximumMarks: { type: Number, required: true, min: 1 },
  marksObtained: { type: Number, required: true, min: 0 },
  examinationDate: { type: Date, required: true }
}, { timestamps: true });

// Validate obtained marks <= maximum marks (Mongoose 9 sync/throwing hook)
academicResultSchema.pre('save', function() {
  if (this.marksObtained > this.maximumMarks) {
    throw new Error('Marks obtained cannot exceed maximum marks.');
  }
});

module.exports = mongoose.model('AcademicResult', academicResultSchema);
