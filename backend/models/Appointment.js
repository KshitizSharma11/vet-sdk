const mongoose = require('mongoose');

const AppointmentSchema = new mongoose.Schema({
  ownerName: {
    type: String,
    required: true
  },
  petName: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  sessionId: {
    type: String,
    required: true // Link to the conversation where booking happened
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Appointment', AppointmentSchema);
