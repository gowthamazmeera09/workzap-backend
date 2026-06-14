const cloudinary =
  require("cloudinary").v2;

cloudinary.config({

  cloud_name: "dt2c7lisp",

  api_key: "557124486526656",

  api_secret: "petKATfUdy3dv_cgl8JJTwfWvCQ"

});

module.exports =
  cloudinary;