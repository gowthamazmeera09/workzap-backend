const mongoose = require("mongoose");

const upload =
require("../middleware/upload");

const cloudinary =
require("../config/cloudinary");

const streamifier =
require("streamifier");

const workerSchema =
  new mongoose.Schema({
    userId: String,

    name: {
      type: String,
      default: ""
    },

    phone: {
      type: String,
      default: ""
    },

    email: {
      type: String,
      default: ""
    },

    aadharCard: {
      type: String,
      default: ""
    },

    serviceTypes: {
      type: [String],
      default: []
    },

    image: {
      type: String,
      default: ""
    },

    cloudinaryId: {
      type: String,
      default: ""
    },

    isOnline: {
      type: Boolean,
      default: false
    },

    isBlocked: {
      type: Boolean,
      default: false
    },

    location: {

      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },

      coordinates: {
        type: [Number],
        required: true
      }

    },

    totalJobs: {
      type: Number,
      default: 0
    },

    walletBalance: {
      type: Number,
      default: 0
    },
    rating: {
      type: Number,
      default: 0
    },

    totalReviews: {
      type: Number,
      default: 0
    },
    upiId: String,

    bankName: String,

    accountNumber: String,

    ifsc: String,

    reviews: [

      {

        userName: String,

        rating: Number,

        comment: String,

        createdAt: {
          type: Date,
          default: Date.now
        }

      }

    ],

  });

workerSchema.index({
  location: "2dsphere"
});

module.exports =
  mongoose.model(
    "Worker",
    workerSchema
  );