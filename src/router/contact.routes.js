
import express from "express";

import {
    sendEnquire,
    getEnquire,
    updateEnquire,
    deleteEnquire
} from "../controllers/contact.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/enquire", sendEnquire);

router.get("/admin/get", requiredToLogin, getEnquire);

router.put("/admin/update", requiredToLogin, updateEnquire);

router.delete("/admin/delete", requiredToLogin, deleteEnquire);

export default router;
