
import express from "express";
import {
    addLanguage,
    updateLanguage,
    getLanguage,
    deleteLanguage
} from "../controllers/language.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/add", requiredToLogin, addLanguage);
router.put("/update", requiredToLogin, updateLanguage);
router.get("/get", getLanguage);
router.delete("/delete", requiredToLogin, deleteLanguage);

export default router;
