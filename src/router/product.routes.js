
import express from "express";
import {
    addProduct,
    updateProduct,
    deleteProduct,
    getProductBySlug,
    getProducts,
    updateStatus,
    getProductsByAdmin
} from "../controllers/product.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import upload from "../middlewares/multer.middleware.js";

const router = express.Router();

router.post("/add",requiredToLogin,
    upload.fields([
        { name: "featureImage", maxCount: 1 },
        { name: "images", maxCount: 10 }
    ]),
    addProduct
);

router.put("/update/:productId",requiredToLogin,upload.fields([
        { name: "featureImage", maxCount: 1 },
        { name: "images", maxCount: 10 }
    ]),
    updateProduct
);

router.delete("/delete/:productId",requiredToLogin,deleteProduct);

router.get("/slug/:slug/",getProductBySlug);

router.get("/",getProducts);

router.patch("/status/:productId",requiredToLogin,updateStatus
);

router.get("/admin",requiredToLogin,getProductsByAdmin);

export default router;
