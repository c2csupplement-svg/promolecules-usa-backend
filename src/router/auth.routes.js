
import express from "express";
import {
    signup,
    login,
    forgetPassword,
    addUser,
    updateStatus,
    deleteUser
} from "../controllers/auth.controller.js";
import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import { userPresent } from "../middlewares/present.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", userPresent, login);
router.put("/forget-password", userPresent , forgetPassword);

router.post("/user/add", requiredToLogin, addUser);
router.patch("/user/status/:userId", requiredToLogin, updateStatus);
router.delete("/user/delete/:userId", requiredToLogin, deleteUser);

export default router;
