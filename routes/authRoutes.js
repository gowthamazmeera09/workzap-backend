const express =
require("express");

const bcrypt =
require("bcryptjs");

const jwt =
require("jsonwebtoken");

const User =
require("../models/User");

const router =
express.Router();


// ============================
// REGISTER
// ============================
router.post(
"/register",
async (req, res) => {

    try {

        const {
            name,
            phone,
            password,
        } = req.body;

        // CHECK EXISTING USER
        const existingUser =
        await User.findOne({
            phone
        });

        if (existingUser) {

            return res.status(400).json({

                message:
                "User already exists"

            });

        }

        // HASH PASSWORD
        const hashedPassword =
        await bcrypt.hash(
            password,
            10
        );

        // CREATE USER
        const user =
        await User.create({

            name,

            phone,

            password:
                hashedPassword,
                isWorker: false

        });

        // GENERATE TOKEN
        const token =
        jwt.sign(

            {
                id: user._id
            },

            "WORKZAP_SECRET",

            {
                expiresIn: "30d"
            }

        );

        res.json({

            token,

            user: {

                _id: user._id,

                name: user.name,

                phone: user.phone,

                isWorker:
    user.isWorker

            }

        });

    } catch (err) {

        console.log(err);

        res.status(500).json({

            message:
            "Server Error"

        });

    }

});


// ============================
// LOGIN
// ============================
router.post(
"/login",
async (req, res) => {

    try {

        const {
            phone,
            password
        } = req.body;

        // FIND USER
        const user =
        await User.findOne({
            phone
        }).select("+password");

        if (!user) {

            return res.status(400).json({

                message:
                "Invalid phone"

            });

        }

        // CHECK PASSWORD
        const isMatch =
        await bcrypt.compare(

            password,

            user.password

        );

        if (!isMatch) {

            return res.status(400).json({

                message:
                "Invalid password"

            });

        }

        // TOKEN
        const token =
        jwt.sign(

            {
                id: user._id
            },

            "WORKZAP_SECRET",

            {
                expiresIn: "30d"
            }

        );

        res.json({

            token,

            user: {

                _id: user._id,

                name: user.name,

                phone: user.phone,

                isWorker:
    user.isWorker

            }

        });

    } catch (err) {

        console.log(err);

        res.status(500).json({

            message:
            "Server Error"

        });

    }

});

module.exports =
router;