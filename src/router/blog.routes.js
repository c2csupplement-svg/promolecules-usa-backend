
import express from "express";
import {
    addBlog,
    updateBlog,
    deleteBlog,
    getBlogBySlug,
    getBlogs,
    getBlogsByAdmin,
    updateBlogStatus
} from "../controllers/blog.controller.js";
import requiredToLogin from "../middlewares/requiredToLogin.middleware.js";
import upload from "../middlewares/multer.middleware.js";

const router = express.Router();

router.post("/add",requiredToLogin,
    upload.fields([{ name: "image", maxCount: 1 }]),
    addBlog
);

router.put("/update/:blogId",requiredToLogin,
    upload.fields([{ name: "image", maxCount: 1 }]),
    updateBlog
);

router.delete("/delete/:blogId", requiredToLogin, deleteBlog);

router.get("/slug/:slug/:language", getBlogBySlug);

router.get("/", getBlogs);

router.get("/admin/get", requiredToLogin, getBlogsByAdmin);

router.patch("/status/:blogId", requiredToLogin, updateBlogStatus);

export default router;
