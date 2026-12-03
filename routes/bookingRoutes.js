module.exports = (io) => {

  const express = require("express");

  const router = express.Router();

  const Booking =
    require("../models/Booking");

  const Worker =
    require("../models/Worker");
  // SEND BOOKING UPDATE TO BOTH USER AND WORKER
  const emitBookingUpdate = (event, booking) => {
    io.to(String(booking.userId)).emit(event, booking);
    io.to(String(booking.workerId)).emit(event, booking);
  };


  // ===========================
  // CREATE BOOKING
  // ===========================
  // ===========================
  // CREATE BOOKING
  // ===========================
  // CREATE BOOKING
  router.post("/", async (req, res) => {

    try {

      const booking =
        await Booking.create(req.body);

      io.to(booking.workerId)
        .emit(
          "newBooking",
          booking
        );

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // GET BOOKINGS
  // ===========================
  router.get("/", async (req, res) => {

    try {

      const bookings =
        await Booking.find()
          .sort({ createdAt: -1 });

      res.json(bookings);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // ACCEPT BOOKING
  // ===========================
  router.post("/accept/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      booking.status = "accepted";

      await booking.save();

      io.to(booking.userId).emit(
        "bookingAccepted",
        booking
      );

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // REJECT BOOKING
  // ===========================
  router.post("/reject/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      await Booking.findByIdAndDelete(
        req.params.id
      );
      io.to(booking.userId).emit(
        "bookingRejected",
        {
          _id: req.params.id
        }
      );

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // ARRIVED
  // ===========================
  router.post("/arrived/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      if (booking.status !== "accepted") {

        return res.status(400).json({
          message:
            "Booking not accepted yet"
        });

      }

      booking.status = "arrived";

      await booking.save();

      io.to(booking.userId).emit(
        "workerArrived",
        booking
      );

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });

  // ===========================
  // SUBMIT QUOTE
  // ===========================
  router.post("/quote/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      booking.quoteAmount =
        req.body.quoteAmount;

      booking.quoteDescription =
        req.body.quoteDescription;

      booking.status = "quoted";

      await booking.save();

      emitBookingUpdate("quoteSubmitted", booking);

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // APPROVE QUOTE
  // ===========================
  router.post(
    "/approve-quote/:id",
    async (req, res) => {

      try {

        const booking =
          await Booking.findById(
            req.params.id
          );

        if (!booking) {

          return res.status(404).json({
            message:
              "Booking not found"
          });

        }

        booking.quoteApproved = true;

        booking.status = "approved";

        // 10% COMMISSION
        booking.commission =
          booking.quoteAmount * 0.10;

        await booking.save();

        emitBookingUpdate("quoteApproved", booking);

        res.json(booking);

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );


  // ===========================
  // REJECT QUOTE
  // ===========================
  router.post(
    "/reject-quote/:id",
    async (req, res) => {

      try {

        const booking =
          await Booking.findById(
            req.params.id
          );

        if (!booking) {

          return res.status(404).json({
            message:
              "Booking not found"
          });

        }

        booking.quoteApproved = false;

        booking.status = "cancelled";

        await booking.save();


        emitBookingUpdate("quoteRejected", booking);

        res.json({
          success: true
        });

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );

  // ===========================
  // START WORK
  // ===========================
  router.post("/start/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      // QUOTE CHECK
      if (!booking.quoteApproved) {

        return res.status(400).json({
          message:
            "Quote not approved yet"
        });

      }

      booking.status = "started";

      await booking.save();

      io.to(booking.userId).emit(
        "workStarted",
        booking
      );

      res.json(booking);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });


  // ===========================
  // COMPLETE WORK
  // ===========================
  router.post("/complete/:id", async (req, res) => {

    try {

      const booking =
        await Booking.findById(
          req.params.id
        );

      if (!booking) {

        return res.status(404).json({
          message: "Booking not found"
        });

      }

      // COMPLETE STATUS
      booking.status = "completed";

      // TOTAL AMOUNT
      const totalAmount =
        booking.quoteAmount || 0;

      // 10% COMMISSION
      const commission =
        totalAmount * 0.10;

      // WORKER AMOUNT
      const workerAmount =
        totalAmount - commission;

      // SAVE IN BOOKING
      booking.platformCommission =
        commission;

      booking.workerEarning =
        workerAmount;

      await booking.save();



      io.to(booking.userId).emit(
        "workCompleted",
        booking
      );

      res.json({

        message:
          "Job completed",

        commission,

        workerEarning:
          workerAmount,

        workerEarning:
          workerAmount

      });

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  });
  // ===========================
  // PAY MONEY
  // ===========================
  router.post(
    "/pay/:id",
    async (req, res) => {

      try {

        const booking =
          await Booking.findById(
            req.params.id
          );

        if (!booking) {

          return res.status(404).json({
            message:
              "Booking not found"
          });

        }

        booking.paymentStatus = "paid";

        // SAVE METHOD
        booking.paymentMethod =
          req.body.paymentMethod;

        // FIND WORKER
        const workerData =
          await Worker.findById(
            booking.workerId
          );

        if (!workerData) {

          return res.status(404).json({
            message: "Worker not found"
          });

        }

        // ===========================
        // ONLINE PAYMENT
        // ===========================
        if (
          req.body.paymentMethod ===
          "online"
        ) {

          const earning =
            booking.quoteAmount -
            booking.commission;

          booking.workerEarning =
            earning;

          booking.transactionType =
            "credit";

          // ADD MONEY
          workerData.walletBalance +=
            earning;

        }

        // ===========================
        // CASH PAYMENT
        // ===========================
        else {

          // WORKER GOT CASH DIRECTLY
          booking.workerEarning =
            booking.quoteAmount;

          booking.transactionType =
            "debit";

          // DEDUCT COMMISSION
          workerData.walletBalance -=
            booking.commission;

        }

        // TOTAL JOBS
        workerData.totalJobs += 1;

        // AUTO BLOCK
        if (
          workerData.walletBalance <= -300
        ) {

          workerData.isBlocked = true;

          workerData.isOnline = false;

        }

        await workerData.save();

        await booking.save();

        io.to(booking.workerId).emit(
          "paymentDone",
          booking
        );

        io.to(booking.userId).emit(
          "paymentDone",
          booking
        );

        res.json(booking);

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );

  // ===========================
  // GET WORKER BOOKINGS
  // ===========================
  router.get(
    "/worker/:workerId",
    async (req, res) => {

      try {

        const bookings =
          await Booking.find({

            workerId:
              req.params.workerId

          }).sort({
            createdAt: -1
          });

        res.json(bookings);

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );

  router.get(
    "/worker-history/:workerId",
    async (req, res) => {

      try {

        const bookings =
          await Booking.find({

            workerId:
              req.params.workerId

          })
            .sort({
              createdAt: -1
            });

        res.json(bookings);

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );

  // ===========================
  // SELECT PAYMENT METHOD
  // ===========================
  router.post(
    "/payment-method/:id",
    async (req, res) => {

      try {

        const booking =
          await Booking.findById(
            req.params.id
          );

        if (!booking) {

          return res.status(404).json({
            message:
              "Booking not found"
          });

        }

        booking.paymentMethod =
          req.body.paymentMethod;

        await booking.save();

        io.to(booking.workerId).emit(
          "paymentMethodSelected",
          booking
        );

        res.json(booking);

      } catch (err) {

        res.status(500).json({
          error: err.message
        });

      }

    }
  );

  // GET USER BOOKINGS
  router.get(

    "/user/:userId",

    async (req, res) => {

      try {

        const bookings =
          await Booking.find({

            userId:
              req.params.userId,

            status: {

              $nin: [

                "completed",

                "cancelled"

              ]

            }

          }).sort({

            createdAt: -1

          });

        res.json(bookings);

      } catch (err) {

        res.status(500).json({

          message:
            "Server Error"

        });

      }

    }

  );


  return router;

};