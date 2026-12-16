const express = require("express");
const UserRouter = express.Router();
const userController = require("../controller/userController");

UserRouter.post("/register", userController.register);
UserRouter.post("/login", userController.login);
UserRouter.post("/add-address", userController.addAddress);
UserRouter.post("/update-address", userController.updateAddress);


module.exports = UserRouter;