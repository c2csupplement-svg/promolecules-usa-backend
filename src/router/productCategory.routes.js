
import express from "express";
import {
    addProductCategory,
    updateProductCategory,
    deleteProductCategory,
    updateProductCategoryStatus,
    getProductCategory,
    getProductCategoryByAdmin
} from "../controllers/productCategory.controller.js";
import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/add", requiredToLogin, addProductCategory);
router.put("/update", requiredToLogin, updateProductCategory);
router.delete("/delete", requiredToLogin, deleteProductCategory);
router.patch("/status", requiredToLogin, updateProductCategoryStatus);

router.get("/get", getProductCategory);
router.get("/admin/get", requiredToLogin, getProductCategoryByAdmin);

export default router;
