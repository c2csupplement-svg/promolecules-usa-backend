
import express from "express";

import {
    addBlogCategory,
    updateBlogCategory,
    deleteBlogCategory,
    getBlogCategory,
    getBlogCategoryByAdmin,
    updateBlogCategoryStatus
} from "../controllers/blogCategory.controller.js";

import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";

const router = express.Router();

router.post("/add", requiredToLogin, addBlogCategory);

router.put("/update", requiredToLogin, updateBlogCategory);

router.delete("/delete", requiredToLogin, deleteBlogCategory);

router.get("/get", getBlogCategory);

router.get("/admin/get", requiredToLogin, getBlogCategoryByAdmin);

router.patch("/status", requiredToLogin, updateBlogCategoryStatus);

export default router;
