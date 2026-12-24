
import express from "express";

import {
    addHome,
    updateHome,
    deleteHome,
    getHome,
    getHomeByAdmin,
    updateCategoryStatus,
    updateHomeStatus,
    addReview
} from "../controllers/home.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import upload from "../middlewares/multer.middleware.js";

const router = express.Router();

router.post(
    "/add",
    requiredToLogin,
    upload.any(),
    addHome
);

router.put(
    "/update/:homeId",
    requiredToLogin,
    upload.any(),
    updateHome
);

router.delete(
    "/delete/:homeId",
    requiredToLogin,
    deleteHome
);

router.get("/get", getHome);

router.get(
    "/admin/get",
    requiredToLogin,
    getHomeByAdmin
);

router.patch(
    "/category/status",
    requiredToLogin,
    updateCategoryStatus
);

router.patch(
    "/status/:homeId",
    requiredToLogin,
    updateHomeStatus
);

router.post(
    "/review",
    addReview
);

export default router;
