
import express from "express";

import {
    distributorEnquire,
    updateEnquire,
    getEnquire,
    deleteEnquire
} from "../controllers/distributorEnquire.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/enquire", distributorEnquire);

router.put("/update", requiredToLogin, updateEnquire);

router.get("/admin/get", requiredToLogin, getEnquire);

router.delete("/delete", requiredToLogin, deleteEnquire);

export default router;
