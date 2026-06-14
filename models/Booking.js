const mongoose =
require("mongoose");

const bookingSchema =
new mongoose.Schema(

  {

    // ===========================
    // USER & WORKER
    // ===========================
    userId: String,

    workerId: String,

    serviceType: String,

    // ===========================
    // STATUS
    // ===========================
    status: {

      type: String,

      enum: [

        "pending",

        "accepted",

        "arrived",

        "quoted",

        "approved",

        "started",

        "completed",

        "cancelled"

      ],

      default: "pending"

    },

    // ===========================
    // QUOTATION
    // ===========================
    quoteAmount: {

      type: Number,

      default: 0

    },

    quoteDescription: {

      type: String,

      default: ""

    },

    quoteApproved: {

      type: Boolean,

      default: false

    },

    // ===========================
    // LOCATION
    // ===========================
    location: {

      lat: Number,

      lng: Number

    },

    // ===========================
    // COMMISSION
    // ===========================
    commission: {

      type: Number,

      default: 0

    },

    platformCommission: {

      type: Number,

      default: 0

    },

    // ===========================
    // PAYMENT
    // ===========================
    paymentStatus: {

      type: String,

      enum: [

        "pending",

        "paid"

      ],

      default: "pending"

    },

    // cash / online
    paymentMethod: {

      type: String,

      enum: [

        "cash",

        "online"

      ],

      default: "cash"

    },

    // ===========================
    // EARNINGS
    // ===========================
    workerEarning: {

      type: Number,

      default: 0

    },

    // credit / debit
    transactionType: {

      type: String,

      enum: [

        "credit",

        "debit"

      ],

      default: "credit"

    }

  },

  // ===========================
  // AUTO DATE
  // ===========================
  {

    timestamps: true

  }

);

module.exports =

mongoose.model(

  "Booking",

  bookingSchema

);