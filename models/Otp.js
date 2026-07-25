const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({

  email: {
    type: String,
    required: true,
    lowercase: true
  },

  name: String,

  phone: String,

  otp: {
    type: String,
    required: true
  },

  purpose: {
    type: String,
    enum: ["register", "login"],
    required: true
  },

  expiresAt: {
    type: Date,
    required: true
  },

  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300
  }

});

module.exports = mongoose.model("Otp", otpSchema);