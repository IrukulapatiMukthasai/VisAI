const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  passwordHash: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['student', 'dso_officer', 'compliance_admin', 'auditor'],
    default: 'student'
  },
  institution: {
    type: String,
    default: 'University Global Services'
  },
  visaType: {
    type: String,
    trim: true,
    maxlength: 100,
    default: ''
  },
  visaValidFrom: {
    type: Date,
    default: null
  },
  visaValidUntil: {
    type: Date,
    default: null
  },
  passportType: {
    type: String,
    enum: ['', 'ordinary', 'diplomatic', 'official', 'service', 'emergency', 'other'],
    default: ''
  },
  passportValidUntil: {
    type: Date,
    default: null
  },
  preferredLanguage: {
    type: String,
    default: 'en-IN'
  },
  languageName: {
    type: String,
    default: 'English'
  },
  voiceEnabled: {
    type: Boolean,
    default: true
  },
  voiceSpeed: {
    type: Number,
    default: 1.0
  },
  autoSpeak: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', UserSchema);

