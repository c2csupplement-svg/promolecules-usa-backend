
import mongoose from "mongoose";
import Blog from "../models/blog.model.js";
import BlogCategory from "../models/blogCategory.model.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

const languageFields = [
    "english",
    "arabic",
    "farsi",
    "french",
    "malay",
    "postuguese",
    "russian",
    "spainsh",
    "uzbek"
];

const parseJSON = (value) => {
    if (typeof value !== "string") return value;
    return JSON.parse(value);
};

const validateLanguage = (language, data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return `${language} content is required and must be an object.`;
    }

    if (!data.title?.trim() || !data.description?.trim()) {
        return `${language} title and description are required.`;
    }

    return null;
};

export const addBlog = async (req, res) => {
    try {
        const { categoryId, slug, status, seo } = req.body;

        if (!categoryId || !slug?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category and slug are required."
            });
        }

        const categoryExists = await BlogCategory.findById(categoryId);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Blog category not found."
            });
        }

        const languages = {};

        for (const language of languageFields) {
            const data = parseJSON(req.body[language]);

            const error = validateLanguage(language, data);

            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error
                });
            }

            languages[language] = data;
        }

        const existingBlog = await Blog.findOne({
            slug: slug.trim()
        });

        if (existingBlog) {
            return res.status(409).json({
                success: false,
                message: "Blog with this slug already exists."
            });
        }

        for (const language of languageFields) {
            const image = req.files?.[`${language}Image`]?.[0];

            if (image) {
                const result = await uploadToCloudinary(
                    image.buffer,
                    slug.trim()
                );

                languages[language].image = result.secure_url;
            }
        }

        const blog = await Blog.create({
            categoryId,
            slug: slug.trim(),
            status: status === undefined
                ? true
                : status === true || status === "true",
            seo: seo ? parseJSON(seo) : {},
            ...languages
        });

        return res.status(201).json({
            success: true,
            message: "Blog added successfully.",
            blog
        });

    } catch (err) {
        console.error("Add Blog Error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Blog slug already exists."
            });
        }

        return res.status(
            err instanceof SyntaxError || err.name === "ValidationError"
                ? 400 : 500
        ).json({
            success: false,
            message: err.message
        });
    }
};

export const updateBlog = async (req, res) => {
    try {
        const { blogId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID."
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found."
            });
        }

        const {
            categoryId,
            slug,
            status,
            seo
        } = req.body;

        const updateData = {};

        if (categoryId !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            const categoryExists = await BlogCategory.findById(categoryId);

            if (!categoryExists) {
                return res.status(404).json({
                    success: false,
                    message: "Blog category not found."
                });
            }

            updateData.categoryId = categoryId;
        }

        if (slug !== undefined) {
            if (!slug.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Slug is required."
                });
            }

            const existingBlog = await Blog.findOne({
                slug: slug.trim(),
                _id: { $ne: blogId }
            });

            if (existingBlog) {
                return res.status(409).json({
                    success: false,
                    message: "Blog slug already exists."
                });
            }

            updateData.slug = slug.trim();
        }

        if (status !== undefined) {
            updateData.status = status === true || status === "true";
        }

        if (seo !== undefined) {
            updateData.seo = parseJSON(seo);
        }

        for (const language of languageFields) {
            if (req.body[language] !== undefined) {
                const data = parseJSON(req.body[language]);

                const error = validateLanguage(language, data);

                if (error) {
                    return res.status(400).json({
                        success: false,
                        message: error
                    });
                }

                updateData[language] = {
                    ...blog[language].toObject(),
                    ...data
                };
            }

            const image = req.files?.[`${language}Image`]?.[0];

            if (image) {
                const result = await uploadToCloudinary(
                    image.buffer,
                    slug || blog.slug
                );

                const existingLanguageData =
                    updateData[language] || blog[language].toObject();

                updateData[language] = {
                    ...existingLanguageData,
                    image: result.secure_url
                };
            }
        }

        const updatedBlog = await Blog.findByIdAndUpdate(
            blogId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Blog updated successfully.",
            blog: updatedBlog
        });

    } catch (err) {
        console.error("Update Blog Error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Blog slug already exists."
            });
        }

        return res.status(
            err instanceof SyntaxError || err.name === "ValidationError"
                ? 400 : 500
        ).json({
            success: false,
            message: err.message
        });
    }
};

export const deleteBlog = async (req, res) => {
    try {
        const { blogId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID."
            });
        }

        const blog = await Blog.findByIdAndDelete(blogId);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Blog deleted successfully."
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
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

        const selectedLanguage = language.toLowerCase().trim();

        if (!languageFields.includes(selectedLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language."
            });
        }

        const blog = await Blog.findOne({
            slug: slug.trim()
        })
            .select(`
                _id
                categoryId
                slug
                status
                seo
                ${selectedLanguage}
            `)
            .populate({
                path: "categoryId",
                select: "_id slug"
            })
            .lean();

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found."
            });
        }

        return res.status(200).json({
            success: true,
            blog
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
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
            language
        } = req.query;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        const selectedLanguage = language.toLowerCase().trim();

        if (!languageFields.includes(selectedLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language."
            });
        }

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (typeof search === "string" && search.trim()) {
            filter.$or = [
                {
                    slug: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    [`${selectedLanguage}.title`]: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    [`${selectedLanguage}.description`]: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                }
            ];
        }

        if (categoryId) {
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            filter.categoryId = categoryId;
        }

        if (status !== undefined) {
            filter.status = status === "true";
        }

        const [blogs, total] = await Promise.all([
            Blog.find(filter)
                .select(`
                    _id
                    categoryId
                    slug
                    status
                    seo
                    ${selectedLanguage}
                `)
                .populate({
                    path: "categoryId",
                    select: "_id slug"
                })
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            Blog.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: blogs.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            blogs
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};
