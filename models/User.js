const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

  name: String,

  phone: {

    type: String,

    unique: true

  },

  password: {

    type: String,

    select: false

  },

  // NEW SINGLE ACCOUNT SYSTEM
  isWorker: {

    type: Boolean,

    default: false

  },

  createdAt: {

    type: Date,

    default: Date.now

  }

});

module.exports =
  mongoose.model(
    "User",
    userSchema
  );