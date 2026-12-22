
import mongoose from "mongoose";
import Blog from "../models/blog.model.js";
import BlogCategory from "../models/blogCategory.model.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";
import Log from "../models/log.model.js";

const CLOUDINARY_FOLDER = "blogs";

const isValidId = (id) => mongoose.isValidObjectId(id);

const parseJSON = (value, fallback = {}) => {
    if (value === undefined || value === null || value === "") {
        return fallback;
    }

    if (typeof value !== "string") return value;

    try {
        return JSON.parse(value);
    } catch {
        throw new Error("Invalid JSON format.");
    }
};

const getPublicId = (imageUrl) => {
    if (!imageUrl) return null;

    const match = imageUrl.match(
        /\/upload\/(?:v\d+\/)?(.+)\.[^/.]+$/
    );

    return match?.[1] || null;
};

const uploadImage = async (file, folder) => {
    const result = await uploadToCloudinary(
        file.buffer,
        folder
    );

    if (!result?.secure_url) {
        throw new Error("Blog image upload failed.");
    }

    return result.secure_url;
};

const removeImage = async (imageUrl) => {
    const publicId = getPublicId(imageUrl);

    if (publicId) {
        await deleteFromCloudinary(publicId);
    }
};

const validateBlogData = (data) => {
    if (data.seo !== undefined) {
        if (
            !data.seo ||
            typeof data.seo !== "object" ||
            Array.isArray(data.seo)
        ) {
            throw new Error("SEO must be an object.");
        }
    }
};

const handleError = (res, error) => {
    console.error("Blog API Error:", error);

    const clientError =
        error.name === "ValidationError" ||
        error.name === "CastError" ||
        error instanceof SyntaxError ||
        /required|invalid|must be/i.test(error.message || "");

    return res.status(
        error.code === 11000 ? 409 : clientError ? 400 : 500
    ).json({
        success: false,
        message: error.code === 11000
            ? "Blog slug already exists."
            : error.message || "Something went wrong."
    });
};

const sendNotFound = (res) =>
    res.status(404).json({
        success: false,
        message: "Blog not found."
    });

export const addBlog = async (req, res) => {
    let uploadedImage;

    try {
        const {
            categoryId,
            slug,
            language,
            languageId,
            title,
            description,
            content,
            author,
            seo,
            status
        } = req.body;

        const { name, email, _id } = req?.user;

        if (!categoryId || !slug?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category and slug are required."
            });
        }

        if (!isValidId(categoryId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID."
            });
        }

        if (!language?.trim() || !isValidId(languageId)) {
            return res.status(400).json({
                success: false,
                message: "Valid language and language ID are required."
            });
        }

        if (!title?.trim() || !description?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required."
            });
        }

        if (
            status !== undefined &&
            typeof status !== "boolean" &&
            !["true", "false"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid status value."
            });
        }

        const [categoryExists, existingBlog] = await Promise.all([
            BlogCategory.exists({ _id: categoryId }),
            Blog.exists({ slug: slug.trim() })
        ]);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Blog category not found."
            });
        }

        if (existingBlog) {
            return res.status(409).json({
                success: false,
                message: "Blog slug already exists."
            });
        }

        const blogData = {
            categoryId,
            slug: slug.trim(),
            language: language.trim(),
            languageId,
            title: title.trim(),
            description: description.trim(),
            content,
            author,
            seo: parseJSON(seo, {}),
            status: status === undefined
                ? true
                : status === true || status === "true"
        };

        validateBlogData(blogData);

        const image = req.files?.image?.[0] || req.file;

        if (image) {
            uploadedImage = await uploadImage(
                image,
                `${CLOUDINARY_FOLDER}/${slug.trim()}`
            );

            blogData.image = uploadedImage;
        }

        const blog = await Blog.create(blogData);

        await Log.create({
            name: name,
            userId: _id,
            email: email,
            action: "Add Blog"
        })

        return res.status(201).json({
            success: true,
            message: "Blog added successfully.",
            blog
        });

    } catch (err) {
        if (uploadedImage) {
            try {
                await removeImage(uploadedImage);
            } catch (deleteError) {
                console.error("Cloudinary Cleanup Error:", deleteError);
            }
        }

        return handleError(res, err);
    }
};

export const updateBlog = async (req, res) => {
    let uploadedImage;

    try {
        const { blogId } = req.params;

        if (!isValidId(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID."
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) return sendNotFound(res);

        const {
            categoryId,
            slug,
            language,
            languageId,
            title,
            description,
            content,
            author,
            seo,
            status
        } = req.body;

        const { name, email, _id } = req?.user;

        const updateData = {};

        if (categoryId !== undefined) {
            if (!isValidId(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            const categoryExists = await BlogCategory.exists({
                _id: categoryId
            });

            if (!categoryExists) {
                return res.status(404).json({
                    success: false,
                    message: "Blog category not found."
                });
            }

            updateData.categoryId = categoryId;
        }

        if (slug !== undefined) {
            if (!slug?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Slug is required."
                });
            }

            updateData.slug = slug.trim();

            const existingBlog = await Blog.exists({
                slug: updateData.slug,
                _id: { $ne: blogId }
            });

            if (existingBlog) {
                return res.status(409).json({
                    success: false,
                    message: "Blog slug already exists."
                });
            }
        }

        if (language !== undefined) {
            if (!language?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Language is required."
                });
            }

            updateData.language = language.trim();
        }

        if (languageId !== undefined) {
            if (!isValidId(languageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid language ID."
                });
            }

            updateData.languageId = languageId;
        }

        if (title !== undefined) {
            if (!title?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Title is required."
                });
            }

            updateData.title = title.trim();
        }

        if (description !== undefined) {
            if (!description?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Description is required."
                });
            }

            updateData.description = description.trim();
        }

        if (content !== undefined) {
            updateData.content = content;
        }

        if (author !== undefined) {
            updateData.author = author;
        }

        if (status !== undefined) {
            if (
                typeof status !== "boolean" &&
                !["true", "false"].includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            updateData.status = status === true || status === "true";
        }

        if (seo !== undefined) {
            updateData.seo = parseJSON(seo);
        }

        validateBlogData(updateData);

        const image = req.files?.image?.[0] || req.file;
        const oldImage = blog.image;

        if (image) {
            uploadedImage = await uploadImage(
                image,
                `${CLOUDINARY_FOLDER}/${updateData.slug || blog.slug}`
            );

            updateData.image = uploadedImage;
        }

        const updatedBlog = await Blog.findByIdAndUpdate(
            blogId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        if (uploadedImage && oldImage) {
            try {
                await removeImage(oldImage);
            } catch (deleteError) {
                console.error(
                    "Old Blog Image Deletion Error:",
                    deleteError
                );
            }
        }
        await Log.create({
            name: name,
            userId: _id,
            email: email,
            action: `Update Product Blog: ${blogId}`
        })


        return res.status(200).json({
            success: true,
            message: "Blog updated successfully.",
            blog: updatedBlog
        });

    } catch (err) {
        if (uploadedImage) {
            try {
                await removeImage(uploadedImage);
            } catch (deleteError) {
                console.error("Cloudinary Cleanup Error:", deleteError);
            }
        }

        return handleError(res, err);
    }
};

export const deleteBlog = async (req, res) => {
    try {
        const { blogId } = req.params;
        const {name, email, _id} = req?.user;
        if (!isValidId(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID."
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) return sendNotFound(res);

        await Blog.findByIdAndDelete(blogId);

        if (blog.image) {
            try {
                await removeImage(blog.image);
            } catch (deleteError) {
                console.error(
                    "Cloudinary Image Deletion Error:",
                    deleteError
                );
            }
        }

        await Log.create({
            name: name,
            userId: _id,
            email: email,
            action: "Delete Blog"
        })

        return res.status(200).json({
            success: true,
            message: "Blog deleted successfully."
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBlogBySlug = async (req, res) => {
    try {
        const { slug, language } = req.params;

        if (!slug?.trim() || !language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language and slug are required."
            });
        }

        const blog = await Blog.findOne({
            slug: slug.trim(),
            language: language.trim().toLowerCase(),
            status: true
        })
            .populate({
                path: "categoryId",
                select: "_id slug"
            })
            .lean();

        if (!blog) return sendNotFound(res);

        return res.status(200).json({
            success: true,
            message: "Blog fetched successfully.",
            blog
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBlogs = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            categoryId,
            status,
            language,
            languageId
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (language?.trim()) {
            filter.language = language.trim().toLowerCase();
        }

        if (languageId?.trim()) {
            if (!isValidId(languageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid language ID."
                });
            }

            filter.languageId = new mongoose.Types.ObjectId(languageId);
        }

        if (categoryId?.trim()) {
            if (!isValidId(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            filter.categoryId = new mongoose.Types.ObjectId(categoryId);
        }

        if (status !== undefined && status !== "") {
            if (!["true", "false"].includes(String(status))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            filter.status = status === "true";
        }

        if (search?.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { slug: searchRegex },
                { title: searchRegex },
                { description: searchRegex },
                { author: searchRegex }
            ];
        }

        const [result] = await Blog.aggregate([
            {
                $match: filter
            },
            {
                $sort: {
                    createdAt: -1,
                    _id: -1
                }
            },
            {
                $facet: {
                    blogs: [
                        {
                            $skip: (currentPage - 1) * perPage
                        },
                        {
                            $limit: perPage
                        },
                        {
                            $lookup: {
                                from: "blogcategories",
                                localField: "categoryId",
                                foreignField: "_id",
                                pipeline: [
                                    {
                                        $project: {
                                            _id: 1,
                                            slug: 1
                                        }
                                    }
                                ],
                                as: "categoryId"
                            }
                        },
                        {
                            $unwind: {
                                path: "$categoryId",
                                preserveNullAndEmptyArrays: true
                            }
                        }
                    ],
                    totalCount: [
                        {
                            $count: "total"
                        }
                    ]
                }
            }
        ]);

        const total = result.totalCount[0]?.total || 0;

        return res.status(200).json({
            success: true,
            count: result.blogs.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            blogs: result.blogs
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBlogsByAdmin = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            categoryId,
            status,
            language
        } = req.body;

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (search?.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { slug: searchRegex },
                { title: searchRegex },
                { description: searchRegex },
                { author: searchRegex }
            ];
        }

        if (categoryId?.trim()) {
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category Id."
                });
            }

            if (language?.trim()) {
                filter.categoryId = new mongoose.Types.ObjectId(categoryId);
            } else {
                const category = await BlogCategory.findById(categoryId)
                    .select("relateCategoryId")
                    .lean();

                if (!category) {
                    return res.status(404).json({
                        success: false,
                        message: "Blog category not found."
                    });
                }

                filter.categoryId = {
                    $in: [
                        category._id,
                        ...(category.relateCategoryId || [])
                    ]
                };
            }
        }

        if (status !== undefined && status !== "") {
            if (
                typeof status !== "boolean" &&
                !["true", "false"].includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            filter.status = status === true || status === "true";
        }

        if (language?.trim()) {
            filter.language = language.trim();
        }

        const [result] = await Blog.aggregate([
            {
                $match: filter
            },
            {
                $sort: {
                    createdAt: -1,
                    _id: -1
                }
            },
            {
                $facet: {
                    blogs: [
                        {
                            $skip: (currentPage - 1) * perPage
                        },
                        {
                            $limit: perPage
                        },
                        {
                            $lookup: {
                                from: "blogcategories",
                                localField: "categoryId",
                                foreignField: "_id",
                                pipeline: [
                                    {
                                        $project: {
                                            _id: 1,
                                            slug: 1
                                        }
                                    }
                                ],
                                as: "categoryId"
                            }
                        },
                        {
                            $unwind: {
                                path: "$categoryId",
                                preserveNullAndEmptyArrays: true
                            }
                        }
                    ],
                    totalCount: [
                        {
                            $count: "total"
                        }
                    ]
                }
            }
        ]);

        const total = result.totalCount[0]?.total || 0;

        return res.status(200).json({
            success: true,
            message: "Blogs fetched successfully.",
            blogs: result.blogs,
            pagination: {
                total,
                page: currentPage,
                limit: perPage,
                totalPages: Math.ceil(total / perPage)
            }
        });

    } catch (err) {
        console.error("Get Blogs By Admin Error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const updateBlogStatus = async (req, res) => {
    try{
        const {blogId} = req.params;
        const {name, email, _id} = req?.user;

        if(blogId){
            return res.status(400).json({success:false, message: "Blog id is required."});
        }

        const blog = await Blog.findById(blogId);

        if(!blog){
            return res.status(404).json({success: false, message: "Blog not found."});
        }

        blog.status = !blog.status;

        await blog.save();
        
        await Log.create({
            name: name,
            userId: _id,
            email: email,
            action: `Update Blog Status: ${blogId}`
        })

        return res.status(200).json({success:false, message: "Blog Status successfully."})
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message})
    }
}

