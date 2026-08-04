const express = require("express");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Otp = require("../models/Otp");

const sendEmail = require("../utils/sendEmail");

const router = express.Router();

// ========================================
// PLAY STORE REVIEW ACCOUNT
// ========================================

const REVIEWER = {
  name: "Play Store Reviewer",
  email: "reviewer@gmail.com",
  phone: "9999999999",
  otp: "123456"
};


// ========================================
// GENERATE OTP
// ========================================
function generateOTP() {

  return Math.floor(
    100000 + Math.random() * 900000
  ).toString();

}


// ========================================
// SEND REGISTER OTP
// ========================================
router.post("/send-register-otp", async (req, res) => {

  try {

    const {

      name,
      email,
      phone

    } = req.body;

    // VALIDATION
    if (!name || !email || !phone) {

      return res.status(400).json({

        message: "All fields are required"

      });

    }

    // EMAIL EXISTS
    const existingEmail =
      await User.findOne({

        email: email.toLowerCase()

      });

    if (existingEmail) {

      return res.status(400).json({

        message: "Email already registered"

      });

    }

    // PHONE EXISTS
    const existingPhone =
      await User.findOne({

        phone

      });

    if (existingPhone) {

      return res.status(400).json({

        message: "Phone already registered"

      });

    }

    // DELETE OLD OTP
    await Otp.deleteMany({

      email: email.toLowerCase(),

      purpose: "register"

    });

    // GENERATE OTP
    const otp = generateOTP();

    // SAVE OTP
    await Otp.create({

      name,

      email: email.toLowerCase(),

      phone,

      otp,

      purpose: "register",

      expiresAt: new Date(

        Date.now() + 5 * 60 * 1000

      )

    });

    // SEND EMAIL
    await sendEmail(

      email,

      otp

    );

    return res.json({

      success: true,

      message: "OTP sent successfully"

    });

  }

  catch (err) {

    console.log(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});
// ========================================
// VERIFY REGISTER OTP
// ========================================
router.post("/verify-register-otp", async (req, res) => {

  try {

    const {

      email,
      otp

    } = req.body;

    // VALIDATION
    if (!email || !otp) {

      return res.status(400).json({

        success: false,

        message: "Email and OTP are required"

      });

    }

    // FIND OTP
    const otpDoc = await Otp.findOne({

      email: email.toLowerCase(),

      purpose: "register"

    });

    if (!otpDoc) {

      return res.status(400).json({

        success: false,

        message: "OTP not found or expired"

      });

    }

    // CHECK EXPIRY
    if (otpDoc.expiresAt < new Date()) {

      await Otp.deleteOne({

        _id: otpDoc._id

      });

      return res.status(400).json({

        success: false,

        message: "OTP expired"

      });

    }

    // CHECK OTP
    if (otpDoc.otp !== otp) {

      return res.status(400).json({

        success: false,

        message: "Invalid OTP"

      });

    }

    // DOUBLE CHECK EMAIL
    const emailExists = await User.findOne({

      email: otpDoc.email

    });

    if (emailExists) {

      await Otp.deleteOne({

        _id: otpDoc._id

      });

      return res.status(400).json({

        success: false,

        message: "Email already registered"

      });

    }

    // DOUBLE CHECK PHONE
    const phoneExists = await User.findOne({

      phone: otpDoc.phone

    });

    if (phoneExists) {

      await Otp.deleteOne({

        _id: otpDoc._id

      });

      return res.status(400).json({

        success: false,

        message: "Phone already registered"

      });

    }

    // CREATE USER
    const user = await User.create({

      name: otpDoc.name,

      email: otpDoc.email,

      phone: otpDoc.phone,

      isEmailVerified: true,

      isWorker: false

    });

    // DELETE OTP
    await Otp.deleteOne({

      _id: otpDoc._id

    });

    // GENERATE TOKEN
    const token = jwt.sign(

      {

        id: user._id

      },

      process.env.JWT_SECRET,

      {

        expiresIn: "30d"

      }

    );

    return res.json({

      success: true,

      token,

      user: {

        _id: user._id,

        name: user.name,

        email: user.email,

        phone: user.phone,

        isWorker: user.isWorker

      }

    });

  }

  catch (err) {

    console.log(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});
// ========================================
// SEND LOGIN OTP
// ========================================
router.post("/send-login-otp", async (req, res) => {

  try {

    const { email } = req.body;
    // PLAY STORE REVIEWER
if (email.toLowerCase() === REVIEWER.email) {

    let user = await User.findOne({
        email: REVIEWER.email
    });

    if (!user) {

        user = await User.create({

            name: REVIEWER.name,

            email: REVIEWER.email,

            phone: REVIEWER.phone,

            isEmailVerified: true,

            isWorker: false

        });

    }

    return res.json({

        success: true,

        message: "OTP sent successfully"

    });

}

    // VALIDATION
    if (!email) {

      return res.status(400).json({

        success: false,

        message: "Email is required"

      });

    }

    // FIND USER
    const user = await User.findOne({

      email: email.toLowerCase()

    });

    if (!user) {

      return res.status(404).json({

        success: false,

        message: "User not found"

      });

    }

    // DELETE OLD LOGIN OTP
    await Otp.deleteMany({

      email: email.toLowerCase(),

      purpose: "login"

    });

    // GENERATE OTP
    const otp = generateOTP();

    // SAVE OTP
    await Otp.create({

      email: email.toLowerCase(),

      otp,

      purpose: "login",

      expiresAt: new Date(

        Date.now() + 5 * 60 * 1000

      )

    });

    // SEND EMAIL
    await sendEmail(

      email,

      otp

    );

    return res.json({

      success: true,

      message: "OTP sent successfully"

    });

  }

  catch (err) {

    console.log(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});
// ========================================
// VERIFY LOGIN OTP
// ========================================
router.post("/verify-login-otp", async (req, res) => {

  try {

    const {

      email,
      otp

    } = req.body;

    // PLAY STORE REVIEW ACCOUNT

if (
    email.toLowerCase() === REVIEWER.email &&
    otp === REVIEWER.otp
) {

    let user = await User.findOne({
        email: REVIEWER.email
    });

    if (!user) {

        user = await User.create({

            name: REVIEWER.name,

            email: REVIEWER.email,

            phone: REVIEWER.phone,

            isEmailVerified: true,

            isWorker: false

        });

    }

    const token = jwt.sign(

        {
            id: user._id
        },

        process.env.JWT_SECRET,

        {
            expiresIn: "30d"
        }

    );

    return res.json({

        success: true,

        token,

        user: {

            _id: user._id,

            name: user.name,

            email: user.email,

            phone: user.phone,

            isWorker: user.isWorker,

            isEmailVerified: true

        }

    });

}

    // VALIDATION
    if (!email || !otp) {

      return res.status(400).json({

        success: false,

        message: "Email and OTP are required"

      });

    }

    // FIND LOGIN OTP
    const otpDoc = await Otp.findOne({

      email: email.toLowerCase(),

      purpose: "login"

    });

    if (!otpDoc) {

      return res.status(400).json({

        success: false,

        message: "OTP not found or expired"

      });

    }

    // CHECK EXPIRY
    if (otpDoc.expiresAt < new Date()) {

      await Otp.deleteOne({

        _id: otpDoc._id

      });

      return res.status(400).json({

        success: false,

        message: "OTP expired"

      });

    }

    // VERIFY OTP
    if (otpDoc.otp !== otp) {

      return res.status(400).json({

        success: false,

        message: "Invalid OTP"

      });

    }

    // FIND USER
    const user = await User.findOne({

      email: email.toLowerCase()

    });

    if (!user) {

      await Otp.deleteOne({

        _id: otpDoc._id

      });

      return res.status(404).json({

        success: false,

        message: "User not found"

      });

    }

    // DELETE OTP
    await Otp.deleteOne({

      _id: otpDoc._id

    });

    // GENERATE JWT
    const token = jwt.sign(

      {

        id: user._id

      },

      process.env.JWT_SECRET,

      {

        expiresIn: "30d"

      }

    );

    return res.json({

      success: true,

      token,

      user: {

        _id: user._id,

        name: user.name,

        email: user.email,

        phone: user.phone,

        isWorker: user.isWorker,

        isEmailVerified: user.isEmailVerified

      }

    });

  }

  catch (err) {

    console.error(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});
// ========================================
// RESEND REGISTER OTP
// ========================================
router.post("/resend-register-otp", async (req, res) => {

  try {

    const { email } = req.body;

    if (!email) {

      return res.status(400).json({

        success: false,

        message: "Email is required"

      });

    }

    const otpDoc = await Otp.findOne({

      email: email.toLowerCase(),

      purpose: "register"

    });

    if (!otpDoc) {

      return res.status(404).json({

        success: false,

        message: "Registration request not found"

      });

    }

    const otp = generateOTP();

    otpDoc.otp = otp;

    otpDoc.expiresAt = new Date(

      Date.now() + 5 * 60 * 1000

    );

    await otpDoc.save();

    await sendEmail(

      email,

      otp

    );

    return res.json({

      success: true,

      message: "OTP resent successfully"

    });

  }

  catch (err) {

    console.error(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});


// ========================================
// RESEND LOGIN OTP
// ========================================
router.post("/resend-login-otp", async (req, res) => {

  try {

    const { email } = req.body;

    if (!email) {

      return res.status(400).json({

        success: false,

        message: "Email is required"

      });

    }

    const user = await User.findOne({

      email: email.toLowerCase()

    });

    if (!user) {

      return res.status(404).json({

        success: false,

        message: "User not found"

      });

    }

    const otp = generateOTP();

    await Otp.findOneAndUpdate(

      {

        email: email.toLowerCase(),

        purpose: "login"

      },

      {

        email: email.toLowerCase(),

        otp,

        purpose: "login",

        expiresAt: new Date(

          Date.now() + 5 * 60 * 1000

        )

      },

      {

        upsert: true,

        new: true

      }

    );

    await sendEmail(

      email,

      otp

    );

    return res.json({

      success: true,

      message: "OTP resent successfully"

    });

  }

  catch (err) {

    console.error(err);

    return res.status(500).json({

      success: false,

      message: "Server Error"

    });

  }

});


// ========================================
// EXPORT ROUTER
// ========================================
module.exports = router;