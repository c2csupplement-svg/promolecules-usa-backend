
import express from "express";
import {
    addBanner,
    updateBanner,
    deleteBanner,
    getBanner,
    getBanners,
    getBannersBYAdmin,
    updateBannerStatus
} from "../controllers/banner.controller.js";
import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import upload from "../middlewares/multer.middleware.js";

const router = express.Router();

router.post(
    "/add",
    requiredToLogin,
    upload.fields([
        { name: "desktop", maxCount: 1 },
        { name: "mobile", maxCount: 1 }
    ]),
    addBanner
);

router.put(
    "/update/:bannerId",
    requiredToLogin,
    upload.fields([
        { name: "desktop", maxCount: 1 },
        { name: "mobile", maxCount: 1 }
    ]),
    updateBanner
);

router.delete("/delete/:bannerId", requiredToLogin, deleteBanner);

router.get("/get/:bannerId", requiredToLogin, getBanner);

router.get("/get", getBanners);

router.get("/admin/get", requiredToLogin, getBannersBYAdmin);

router.patch("/status/:bannerId", requiredToLogin, updateBannerStatus);

export default router;
