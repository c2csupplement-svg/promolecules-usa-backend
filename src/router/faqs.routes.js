
import express from "express";

import {
    addFaqs,
    updateFaqs,
    deleteFaqs,
    getFaq,
    getFaqAdmin,
    updateFaqStatus
} from "../controllers/faqs.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/add", requiredToLogin, addFaqs);
router.put("/update/:faqId", requiredToLogin, updateFaqs);
router.delete("/delete/:faqId", requiredToLogin, deleteFaqs);

router.get("/get", getFaq);
router.get("/admin/get", requiredToLogin, getFaqAdmin);

router.patch("/status/:faqId", requiredToLogin, updateFaqStatus);

export default router;
