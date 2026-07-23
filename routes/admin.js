const express = require("express");
const router = express.Router();

const Withdrawal = require("../models/Withdrawal");
const Worker = require("../models/Worker");
const Booking = require("../models/Booking");
const User = require("../models/User");
const cloudinary = require("../config/cloudinary");

// =======================
// GET ALL WITHDRAWALS
// =======================
router.get("/withdrawals", async (req, res) => {

    try {

        const withdrawals =
            await Withdrawal.find()
                .sort({ createdAt: -1 });

        res.json(withdrawals);

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

// =======================
// APPROVE WITHDRAWAL
// =======================
router.post("/approve/:id", async (req, res) => {

    try {

        const withdrawal =
            await Withdrawal.findById(
                req.params.id
            );

        if (!withdrawal) {

            return res.status(404).json({
                message: "Withdrawal not found"
            });

        }

        if (
            withdrawal.status === "approved"
        ) {

            return res.json({
                message: "Already approved"
            });

        }

        withdrawal.status = "approved";
        withdrawal.approvedAt = new Date();

        await withdrawal.save();

        res.json({
            success: true
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

// =======================
// REJECT WITHDRAWAL
// =======================
router.post("/reject/:id", async (req, res) => {

    try {

        const withdrawal =
            await Withdrawal.findById(
                req.params.id
            );

        if (!withdrawal) {

            return res.status(404).json({
                message: "Withdrawal not found"
            });

        }

        const worker =
            await Worker.findById(
                withdrawal.workerId
            );

        if (worker) {

            worker.walletBalance +=
                Number(withdrawal.amount);

            await worker.save();

            console.log(
                "REJECTED -> WALLET:",
                worker.walletBalance
            );

        }

        withdrawal.status = "rejected";

        await withdrawal.save();

        res.json({
            success: true
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

// =======================
// ADMIN STATS
// =======================
router.get("/stats", async (req, res) => {

    try {

        const workers =
            await Worker.countDocuments();

        const users =
            await User.countDocuments({
                isWorker: false
            });

        const completedJobs =
            await Booking.countDocuments({
                paymentStatus: "paid"
            });

        const pendingWithdrawals =
            await Withdrawal.countDocuments({
                status: "pending"
            });

        const bookings =
            await Booking.find({
                paymentStatus: "paid"
            });

        let totalCommission = 0;

        bookings.forEach(item => {

            totalCommission +=
                item.platformCommission || 0;

        });

        res.json({

            workers,
            users,
            completedJobs,
            pendingWithdrawals,
            totalCommission

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

// ============================
// DELETE ACCOUNT
// ============================
router.delete("/delete-account/:userId", async (req, res) => {

    try {

        // FIND USER
        const user = await User.findById(req.params.userId);

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        // FIND WORKER PROFILE
        const worker = await Worker.findOne({
            userId: user._id
        });

        // ============================
        // WORKER ACCOUNT
        // ============================
        if (worker) {

            // ACTIVE JOB CHECK
            const activeBooking = await Booking.findOne({

                workerId: worker._id,

                status: {
                    $in: [
                        "accepted",
                        "arrived",
                        "quoted",
                        "approved",
                        "started"
                    ]
                }

            });

            if (activeBooking) {

                return res.status(400).json({
                    message:
                        "You cannot delete your account because you have a job in progress. Please complete or cancel your current booking first."
                });

            }

            // PENDING WITHDRAWAL CHECK
            const pendingWithdrawal = await Withdrawal.findOne({

                workerId: worker._id,

                status: "pending"

            });

            if (pendingWithdrawal) {

                return res.status(400).json({
                    message:
                        "Your withdrawal request is currently under review. Please wait until it has been processed before deleting your account."
                });

            }

            // WALLET POSITIVE
            if (worker.walletBalance > 0) {

                return res.status(400).json({
                    message:
                        `You still have ₹${worker.walletBalance} in your wallet. Please withdraw it before deleting your account.`
                });

            }

            // WALLET NEGATIVE
            if (worker.walletBalance < 0) {

                return res.status(400).json({
                    message:
                        `You have ₹${Math.abs(worker.walletBalance)} due. Please clear your outstanding balance before deleting your account.`
                });

            }

            // DELETE IMAGE FROM CLOUDINARY
            if (worker.cloudinaryId) {

                await cloudinary.uploader.destroy(
                    worker.cloudinaryId
                );

            }

            // DELETE WITHDRAWAL HISTORY
            await Withdrawal.deleteMany({
                workerId: worker._id
            });

            // DELETE BOOKINGS AS WORKER
            await Booking.deleteMany({
                workerId: worker._id
            });

            // DELETE WORKER PROFILE
            await Worker.findByIdAndDelete(
                worker._id
            );

        }


        // ============================
        // DELETE USER
        // ============================
        await User.findByIdAndDelete(
            user._id
        );

        res.json({

            success: true,

            message:
                "Your account has been deleted successfully."

        });

    } catch (err) {

        console.log(err);

        res.status(500).json({

            message: "Server Error"

        });

    }

});

module.exports = router;