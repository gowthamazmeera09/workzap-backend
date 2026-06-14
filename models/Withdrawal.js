const mongoose =
require("mongoose");

const withdrawalSchema =
new mongoose.Schema(

  {

    workerId: String,

    workerName: String,

    amount: Number,

    bankName: String,

    accountNumber: String,

    ifsc: String,
    
    workerPhoto: String,

    upiId: String,
    approvedAt: Date,

    status: {

      type: String,

      enum: [

        "pending",

        "approved",

        "rejected"

      ],

      default: "pending"

    }

  },

  {

    timestamps: true

  }

);

module.exports =

mongoose.model(

  "Withdrawal",

  withdrawalSchema

);