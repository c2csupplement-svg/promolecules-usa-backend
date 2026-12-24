
import express from "express";

import {
    addDistributorLanguage,
    getDistributorLanguage,
    updateDistributorLanguage,
    deleteDistributorLanguage
} from "../controllers/distributor.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import upload from "../middlewares/multer.middleware.js";

const router = express.Router();

router.post("/add",requiredToLogin,
    upload.fields([
        { name: "brochure", maxCount: 1 },
        { name: "banner", maxCount: 1 }
    ]),
    addDistributorLanguage
);

router.get("/get",getDistributorLanguage);

router.get("/get/:id",getDistributorLanguage);

router.put("/update/:id",requiredToLogin,
    upload.fields([
        { name: "brochure", maxCount: 1 },
        { name: "banner", maxCount: 1 }
    ]),
    updateDistributorLanguage
);

router.delete("/delete/:id",requiredToLogin,deleteDistributorLanguage);

export default router;
