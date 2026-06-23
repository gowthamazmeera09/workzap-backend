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
                        "Complete or cancel all active jobs before deleting your account."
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
                        "Your withdrawal request is still pending. Please wait until it is processed."
                });

            }

            // WALLET POSITIVE
            if (worker.walletBalance > 0) {

                return res.status(400).json({
                    message:
                        "Please withdraw your wallet balance before deleting your account."
                });

            }

            // WALLET NEGATIVE
            if (worker.walletBalance < 0) {

                return res.status(400).json({
                    message:
                        "Please clear your pending platform dues before deleting your account."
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
        // DELETE BOOKINGS CREATED BY USER
        // ============================
        await Booking.deleteMany({
            userId: user._id
        });

        // ============================
        // DELETE USER
        // ============================
        await User.findByIdAndDelete(
            user._id
        );

        res.json({

            success: true,

            message: "Account deleted successfully."

        });

    } catch (err) {

        console.log(err);

        res.status(500).json({

            message: "Server Error"

        });

    }

});

module.exports = router;