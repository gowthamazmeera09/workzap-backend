const express = require("express");
const router = express.Router();

const Withdrawal = require("../models/Withdrawal");
const Worker = require("../models/Worker");
const Booking = require("../models/Booking");
const User = require("../models/User");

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

module.exports = router;