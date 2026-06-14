const express = require("express");
const router = express.Router();
const Worker = require("../models/Worker");
const User =
  require("../models/User");
const cloudinary =
  require("../config/cloudinary");

const Booking =
  require("../models/Booking");

const Withdrawal =
  require("../models/Withdrawal");
const upload =
  require("../middleware/upload");


const streamifier =
  require("streamifier");


// ===========================
// GET ALL WORKERS
// ===========================
router.get("/", async (req, res) => {

  try {

    const workers =
      await Worker.find({

        isOnline: true,

        isBlocked: false

      });

    console.log("WORKERS:", workers);

    res.json(workers);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});


// ===========================
// ADD WORKER
// ===========================
router.post("/add", async (req, res) => {

  try {

    const worker =
      await Worker.create(
        req.body
      );

    // LIVE UPDATE
    req.io.emit(
      "workerCreated",
      worker
    );

    res.json(worker);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});


// ===========================
// RECHARGE WALLET
// ===========================
router.post("/recharge/:workerId", async (req, res) => {

  try {

    const { amount } = req.body;

    const worker = await Worker.findById(
      req.params.workerId
    );

    if (!worker) {

      return res.status(404).json({
        message: "Worker not found"
      });

    }

    worker.walletBalance += Number(amount);

    // UNBLOCK IF BALANCE OK
    if (worker.walletBalance > -300) {
      worker.isBlocked = false;
    }

    await worker.save();
    req.io.emit(
      "workerUpdated",
      worker
    );

    res.json({
      message: "Recharge successful",
      walletBalance: worker.walletBalance,
      isBlocked: worker.isBlocked
    });

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});


// ===========================
// GET NEARBY WORKERS
// ===========================
router.get("/nearby", async (req, res) => {

  try {

    const workers =
      await Worker.find({

        isOnline: true,

        isBlocked: false

      });

    console.log("Nearby Workers:", workers);

    res.json(workers);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});

// ===========================
// UPDATE ONLINE STATUS
// ===========================
router.post(
  "/online/:workerId",
  async (req, res) => {

    try {

      const worker =
        await Worker.findById(
          req.params.workerId
        );

      if (!worker) {

        return res.status(404).json({
          message:
            "Worker not found"
        });

      }

      worker.isOnline =
        req.body.isOnline;

      await worker.save();
      req.io.emit(
        "workerUpdated",
        worker
      );

      res.json(worker);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);

router.get(
  "/:workerId",
  async (req, res) => {

    try {

      const worker =
        await Worker.findById(
          req.params.workerId
        );

      if (!worker) {

        return res.status(404).json({

          message:
            "Worker not found"

        });

      }

      res.json(worker);

    } catch (err) {

      res.status(500).json({

        error: err.message

      });

    }

  }
);
// ===========================
// UPDATE WORKER
// ===========================

// ===========================
// ONLINE / OFFLINE
// ===========================
// ===========================
// LOGIN WORKER
// ===========================
router.post(
  "/login",
  async (req, res) => {

    try {

      const { phone } =
        req.body;

      const worker =
        await Worker.findOne({

          phone,

          isBlocked: false

        });

      if (!worker) {

        return res.status(404).json({
          message:
            "Worker not found"
        });

      }

      res.json(worker);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);

// ===========================
// REMOVE WORKER MODE
// ===========================
router.put(
  "/remove-worker/:workerId",

  async (req, res) => {

    try {

      const worker =
        await Worker.findById(
          req.params.workerId
        );

      if (!worker) {

        return res.status(404).json({

          message:
            "Worker not found"

        });

      }

      // OFFLINE
      worker.isOnline = false;

      await worker.save();

      req.io.emit(
        "workerUpdated",
        worker
      );

      res.json({

        success: true,

        message:
          "Worker profile removed"

      });

    } catch (err) {

      res.status(500).json({

        error: err.message

      });

    }

  }

);

router.post(
  "/review/:workerId",
  async (req, res) => {

    try {

      const {
        userName,
        rating,
        comment
      } = req.body;

      const worker =
        await Worker.findById(
          req.params.workerId
        );

      if (!worker) {

        return res.status(404).json({
          message: "Worker not found"
        });

      }

      // ADD REVIEW
      worker.reviews.push({

        userName,
        rating,
        comment

      });

      // UPDATE TOTAL REVIEWS
      worker.totalReviews =
        worker.reviews.length;

      // CALCULATE AVERAGE
      const avg =
        worker.reviews.reduce(

          (sum, item) =>

            sum + item.rating,

          0

        ) / worker.reviews.length;

      worker.rating =
        avg.toFixed(1);

      await worker.save();

      res.json({
        message: "Review added"
      });

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);
router.post(
  "/withdraw/:workerId",
  async (req, res) => {

    try {

      const worker =
        await Worker.findById(
          req.params.workerId
        );

      const amount =
        Number(req.body.amount);

      if (
        worker.walletBalance < amount
      ) {

        return res.status(400).json({

          message:
            "Insufficient balance"

        });

      }

      worker.walletBalance -= amount;

      await worker.save();


      // CREATE REQUEST ONLY
      await Withdrawal.create({

        workerId:
          worker._id,

        workerName:
          worker.name,

        workerPhoto:
          worker.image,

        amount,

        bankName:
          worker.bankName,

        accountNumber:
          worker.accountNumber,

        ifsc:
          worker.ifsc,

        upiId:
          worker.upiId

      });

      res.json({

        success: true,

        message:
          "Withdrawal request sent"

      });

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);
router.get(
  "/withdrawals/:workerId",
  async (req, res) => {

    try {

      const withdrawals =
        await Withdrawal.find({

          workerId:
            req.params.workerId

        }).sort({
          createdAt: -1
        });

      res.json(withdrawals);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);

// ===========================
// APPROVE WITHDRAWAL
// ===========================
router.post(

  "/approve-withdraw/:id",

  async (req, res) => {

    try {

      const withdrawal =
        await Withdrawal.findById(
          req.params.id
        );

      if (!withdrawal) {

        return res.status(404).json({

          message:
            "Withdrawal not found"

        });

      }

      // ALREADY APPROVED
      if (
        withdrawal.status ===
        "approved"
      ) {

        return res.status(400).json({

          message:
            "Already approved"

        });

      }

      if (!worker) {

        return res.status(404).json({

          message:
            "Worker not found"

        });

      }

      // UPDATE STATUS
      withdrawal.status =
        "approved";

      withdrawal.approvedAt =
        new Date();

      await withdrawal.save();

      res.json({

        success: true,

        message:
          "Withdrawal approved"

      });

    } catch (err) {

      res.status(500).json({

        error: err.message

      });

    }

  }

);

// ===========================
// REJECT WITHDRAWAL
// ===========================
router.post(

  "/reject-withdraw/:id",

  async (req, res) => {

    try {

      const withdrawal =
        await Withdrawal.findById(
          req.params.id
        );

      if (!withdrawal) {

        return res.status(404).json({

          message:
            "Withdrawal not found"

        });

      }
      const worker =
        await Worker.findById(
          withdrawal.workerId
        );

      if (worker) {

        worker.walletBalance +=
          withdrawal.amount;

        await worker.save();

      }

      withdrawal.status =
        "rejected";

      await withdrawal.save();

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
// CREATE WORKER PROFILE
// ===========================
router.post(

  "/create",

  upload.single("image"),

  async (req, res) => {

    try {

      const {

        userId,

        name,

        phone,

        email,

        serviceTypes,

        aadharCard,

        upiId,

        bankName,

        accountNumber,

        ifsc,
        address,

        latitude,

        longitude

      } = req.body;

      // CHECK EXISTING
      const existingWorker =
        await Worker.findOne({

          userId

        });

      if (existingWorker) {

        return res.status(400).json({

          message:
            "Worker already exists"

        });

      }

      let imageUrl = "";

      let cloudinaryId = "";

      // UPLOAD IMAGE
      if (req.file) {

        const uploadFromBuffer =
          () => {

            return new Promise(

              (resolve, reject) => {

                const stream =
                  cloudinary.uploader.upload_stream(

                    {

                      folder:
                        "workzap-workers"

                    },

                    (error, result) => {

                      if (result) {

                        resolve(result);

                      } else {

                        reject(error);

                      }

                    }

                  );

                streamifier.createReadStream(
                  req.file.buffer
                ).pipe(stream);

              }

            );

          };

        const result =
          await uploadFromBuffer();

        imageUrl =
          result.secure_url;

        cloudinaryId =
          result.public_id;

      }

      // CREATE WORKER
      const worker =
        await Worker.create({


          userId,

          name,

          phone,

          email,

          address,

          serviceTypes:
            JSON.parse(serviceTypes),

          image:
            imageUrl,

          cloudinaryId,

          aadharCard,

          upiId,

          bankName,

          accountNumber,

          ifsc,

          isOnline: true,

          location: {

            type: "Point",

            coordinates: [

              Number(longitude),

              Number(latitude)

            ]

          }

        });
      // UPDATE USER
      await User.findByIdAndUpdate(

        userId,

        {

          isWorker: true

        }

      );

      res.json({

        success: true,

        worker

      });

    } catch (err) {

      console.log(err);

      res.status(500).json({

        message:
          "Server Error"

      });

    }

  }

);
// ===========================
// GET WORKER BY USER ID
// ===========================
router.get(

  "/user/:userId",

  async (req, res) => {

    try {

      const worker =
        await Worker.findOne({

          userId:
            req.params.userId

        });

      res.json(worker);

    } catch (err) {

      res.status(500).json({

        message:
          "Server Error"

      });

    }

  }

);

// UPDATE LOCATION
router.put(

  "/update-location/:id",

  async (req, res) => {

    try {

      const updateData = {

        address:
          req.body.address

      };

      // ONLY UPDATE LOCATION IF PROVIDED
      if (

        req.body.latitude &&
        req.body.longitude

      ) {

        updateData.location = {

          type: "Point",

          coordinates: [

            Number(
              req.body.longitude
            ),

            Number(
              req.body.latitude
            )

          ]

        };

      }

      const worker =
        await Worker.findByIdAndUpdate(

          req.params.id,

          updateData,

          {

            new: true

          }

        );

      res.json(worker);

    } catch (err) {

      console.log(err);

      res.status(500).json({

        message:
          "Server Error"

      });

    }

  }

);

// UPDATE WORKS
router.put(

  "/update-works/:id",

  async (req, res) => {

    try {

      const worker =
        await Worker.findById(
          req.params.id
        );

      if (!worker) {

        return res.status(404).json({

          message:
            "Worker not found"

        });

      }

      worker.serviceTypes =
        req.body.serviceTypes;

      await worker.save();

      req.io.emit(
        "workerUpdated",
        worker
      );

      res.json(worker);

    } catch (err) {

      console.log(err);

      res.status(500).json({

        error: err.message

      });

    }

  }

);

router.put(
  "/update-profile/:id",
  async (req, res) => {

    try {

      const worker =
        await Worker.findByIdAndUpdate(
          req.params.id,
          req.body,
          { new: true }
        );

      res.json(worker);

    } catch (err) {

      res.status(500).json({
        error: err.message
      });

    }

  }
);



module.exports = router;