const nodemailer = require("nodemailer");
console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS:", process.env.EMAIL_PASS ? "Loaded" : "Missing");

const transporter = nodemailer.createTransport({

  service: "gmail",

  auth: {

    user: process.env.EMAIL_USER,

    pass: process.env.EMAIL_PASS

  }

});

const sendEmail = async (email, otp) => {

  try {

    await transporter.sendMail({

      from: `"WorkZap" <${process.env.EMAIL_USER}>`,

      to: email,

      subject: "WorkZap Email Verification",

      html: `
        <div style="font-family:Arial;padding:20px">

          <h2>WorkZap Verification</h2>

          <p>Your OTP is:</p>

          <h1 style="letter-spacing:5px;color:#2962FF;">
            ${otp}
          </h1>

          <p>
            This OTP is valid for
            <b>5 minutes</b>.
          </p>

          <p>
            Do not share this OTP with anyone.
          </p>

        </div>
      `

    });

    console.log("✅ OTP Email Sent");

  } catch (err) {

    console.log("❌ Email Error");

    console.log(err);

    throw err;

  }

};

module.exports = sendEmail;