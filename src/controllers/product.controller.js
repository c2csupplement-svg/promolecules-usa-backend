import Product from "../models/product.model.js";
import ProductCategory from "../models/productCategory.model.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js"
import mongoose from "mongoose";
import Log from "../models/log.model.js";

const parseJSON = (value) => {
    if (typeof value !== "string") return value;
    return JSON.parse(value);
};

const removeImage = async (imageUrl) => {
    const publicId = getPublicId(imageUrl);

    if (publicId) {
        await deleteFromCloudinary(publicId);
    }
};

export const addProduct = async (req, res) => {
    try {
        const {
            categoryId,
            slug,
            name,
            rating,
            status,
            seo,
            language,
            languageId,
            title,
            variant,
            description,
            keybenefits,
            whychooseus,
            howtouse,
            safetyinformation,
            whoshoulduse,
            faqs,
            reviews
        } = req.body;

        if (
            !categoryId?.trim() ||
            !slug?.trim() ||
            !name?.trim() ||
            !language?.trim() ||
            !languageId?.trim() ||
            !title?.trim() ||
            !description?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Category, slug, name, language, languageId, title and description are required."
            });
        }

        if (
            rating === undefined ||
            rating === null ||
            Number.isNaN(Number(rating)) ||
            Number(rating) < 0 ||
            Number(rating) > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be a number between 0 and 5."
            });
        }

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        const categoryExists = await ProductCategory.findById(categoryId);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Product category not found."
            });
        }

        const existingProduct = await Product.findOne({
            slug: slug.trim()
        });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "Product with this slug already exists."
            });
        }

        const parsedVariant = parseJSON(variant);
        const parsedKeyBenefits = parseJSON(keybenefits);
        const parsedWhyChooseUs = parseJSON(whychooseus);
        const parsedHowToUse = parseJSON(howtouse);
        const parsedSafetyInformation = parseJSON(safetyinformation);
        const parsedWhoShouldUse = parseJSON(whoshoulduse);
        const parsedFaqs = parseJSON(faqs);
        const parsedReviews = parseJSON(reviews);
        const parsedSeo = parseJSON(seo);

        if (!Array.isArray(parsedVariant) || parsedVariant.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one product variant is required."
            });
        }

        const arrayFields = [
            { name: "keybenefits", value: parsedKeyBenefits },
            { name: "whychooseus", value: parsedWhyChooseUs },
            { name: "howtouse", value: parsedHowToUse },
            { name: "safetyinformation", value: parsedSafetyInformation },
            { name: "whoshoulduse", value: parsedWhoShouldUse }
        ];

        for (const field of arrayFields) {
            if (
                field.value !== undefined &&
                field.value !== null &&
                !Array.isArray(field.value)
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field.name} must be an array.`
                });
            }
        }

        if (parsedFaqs && !Array.isArray(parsedFaqs)) {
            return res.status(400).json({
                success: false,
                message: "FAQs must be an array."
            });
        }

        if (parsedReviews && !Array.isArray(parsedReviews)) {
            return res.status(400).json({
                success: false,
                message: "Reviews must be an array."
            });
        }

        for (const item of parsedVariant) {
            if (
                !item.flavour?.trim() ||
                item.serving === undefined ||
                item.price === undefined ||
                Number.isNaN(Number(item.serving)) ||
                Number.isNaN(Number(item.price)) ||
                Number(item.serving) < 0 ||
                Number(item.price) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each variant must have valid flavour, serving and price."
                });
            }
        }

        const featuredImage = req.files?.featureImage?.[0];
        const galleryImages = req.files?.images || [];

        if (!featuredImage) {
            return res.status(400).json({
                success: false,
                message: "Featured image is required."
            });
        }

        const featureImageResult = await uploadToCloudinary(
            featuredImage.buffer,
            name
        );

        const imageResult = await Promise.all(
            galleryImages.map(async (image) => {
                const result = await uploadToCloudinary(
                    image.buffer,
                    name
                );

                return result.secure_url;
            })
        );

        const product = await Product.create({
            categoryId,
            slug: slug.trim(),
            name: name.trim(),
            rating: Number(rating),
            featuredImage: featureImageResult.secure_url,
            galleryImages: imageResult,
            language: language.trim(),
            languageId,
            title: title.trim(),
            variant: parsedVariant.map(item => ({
                flavour: item.flavour.trim(),
                serving: Number(item.serving),
                price: Number(item.price)
            })),
            description: description.trim(),
            keybenefits: parsedKeyBenefits || [],
            whychooseus: parsedWhyChooseUs || [],
            howtouse: parsedHowToUse || [],
            safetyinformation: parsedSafetyInformation || [],
            whoshoulduse: parsedWhoShouldUse || [],
            faqs: parsedFaqs || [],
            reviews: parsedReviews || [],
            status: status === undefined
                ? true
                : status === true || status === "true",
            seo: parsedSeo || {}
        });

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Add Product"
        })

        return res.status(201).json({
            success: true,
            message: "Product added successfully.",
            product
        });

    } catch (err) {
        console.error("Add Product Error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists."
            });
        }

        if (err.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: err.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: err.message
        });
    }
};

export const updateProduct = async (req, res) => {
    const uploadedImages = [];

    try {
        const { productId } = req.params;

        if (!productId?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product Id is required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product Id."
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const {
            categoryId,
            slug,
            name,
            rating,
            status,
            seo,
            language,
            languageId,
            title,
            variant,
            description,
            keybenefits,
            whychooseus,
            howtouse,
            safetyinformation,
            whoshoulduse,
            faqs,
            reviews
        } = req.body;

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        const updateData = {};

        const isValidString = value =>
            typeof value === "string" && value.trim().length > 0;

        const validateString = (value, message) => {
            if (!isValidString(value)) {
                const error = new Error(message);
                error.statusCode = 400;
                throw error;
            }

            return value.trim();
        };

        if (categoryId !== undefined) {
            updateData.categoryId = validateString(
                categoryId,
                "Category Id is required."
            );

            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Category Id."
                });
            }

            const categoryExists = await ProductCategory.exists({
                _id: categoryId
            });

            if (!categoryExists) {
                return res.status(404).json({
                    success: false,
                    message: "Product category not found."
                });
            }
        }

        if (slug !== undefined) {
            updateData.slug = validateString(
                slug,
                "Slug is required."
            );

            const existingProduct = await Product.exists({
                slug: updateData.slug,
                _id: { $ne: productId }
            });

            if (existingProduct) {
                return res.status(409).json({
                    success: false,
                    message: "Product slug already exists."
                });
            }
        }

        if (name !== undefined) {
            updateData.name = validateString(
                name,
                "Product name is required."
            );
        }

        if (title !== undefined) {
            updateData.title = validateString(
                title,
                "Product title is required."
            );
        }

        if (description !== undefined) {
            updateData.description = validateString(
                description,
                "Product description is required."
            );
        }

        if (language !== undefined) {
            updateData.language = validateString(
                language,
                "Language is required."
            );
        }

        if (languageId !== undefined) {
            updateData.languageId = validateString(
                languageId,
                "Language Id is required."
            );

            if (!mongoose.Types.ObjectId.isValid(languageId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Language Id."
                });
            }
        }

        if (rating !== undefined) {
            const value = Number(rating);

            if (
                rating === "" ||
                !Number.isFinite(value) ||
                value < 0 ||
                value > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be a number between 0 and 5."
                });
            }

            updateData.rating = value;
        }

        if (status !== undefined) {
            if (
                typeof status !== "boolean" &&
                !["true", "false"].includes(status)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Status must be a boolean value."
                });
            }

            updateData.status = status === true || status === "true";
        }

        if (variant !== undefined) {
            const parsedVariant = parseJSON(variant);

            if (
                !Array.isArray(parsedVariant) ||
                parsedVariant.length === 0 ||
                parsedVariant.some(item =>
                    !item ||
                    !isValidString(item.flavour) ||
                    item.serving === undefined ||
                    item.price === undefined ||
                    !Number.isFinite(Number(item.serving)) ||
                    !Number.isFinite(Number(item.price)) ||
                    Number(item.serving) < 0 ||
                    Number(item.price) < 0
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each variant must have valid flavour, serving and price."
                });
            }

            updateData.variant = parsedVariant.map(
                ({ flavour, serving, price }) => ({
                    flavour: flavour.trim(),
                    serving: Number(serving),
                    price: Number(price)
                })
            );
        }

        const arrayFields = {
            keybenefits,
            whychooseus,
            howtouse,
            safetyinformation,
            whoshoulduse,
            faqs,
            reviews
        };

        const parsedArrays = Object.fromEntries(
            Object.entries(arrayFields)
                .filter(([, value]) => value !== undefined)
                .map(([field, value]) => [
                    field,
                    parseJSON(value)
                ])
        );

        const invalidArray = Object.entries(parsedArrays)
            .find(([, value]) => !Array.isArray(value));

        if (invalidArray) {
            return res.status(400).json({
                success: false,
                message: `${invalidArray[0]} must be an array.`
            });
        }

        Object.assign(updateData, parsedArrays);

        if (seo !== undefined) {
            updateData.seo = parseJSON(seo, {});
        }

        const featuredImage = req.files?.featureImage?.[0];
        const galleryImages = req.files?.images || [];

        const oldFeaturedImage = product.featuredImage;

        if (featuredImage) {
            const result = await uploadToCloudinary(
                featuredImage.buffer,
                updateData.name || product.name
            );

            updateData.featuredImage = result.secure_url;
            uploadedImages.push(result.secure_url);
        }

        if (galleryImages.length) {
            const results = await Promise.all(
                galleryImages.map(image =>
                    uploadToCloudinary(
                        image.buffer,
                        updateData.name || product.name
                    )
                )
            );

            const newGalleryImages = results.map(
                result => result.secure_url
            );

            uploadedImages.push(...newGalleryImages);

            updateData.galleryImages = [
                ...(product.galleryImages || []),
                ...newGalleryImages
            ];
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            productId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProduct) {
            await Promise.allSettled(
                uploadedImages.map(removeImage)
            );

            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        if (featuredImage && oldFeaturedImage) {
            await removeImage(oldFeaturedImage);
        }

        await Log.create({
            name: userName,
            userId,
            email,
            action: "Update Product"
        });

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product: updatedProduct
        });

    } catch (err) {
        console.error("Update Product Error:", err);

        await Promise.allSettled(
            uploadedImages.map(removeImage)
        );

        if (err.statusCode) {
            return res.status(err.statusCode).json({
                success: false,
                message: err.message
            });
        }

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists."
            });
        }

        if (
            err.name === "ValidationError" ||
            err.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: err.message
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        const product = await Product.findByIdAndDelete(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const images = [
            product.featuredImage,
            ...(product.galleryImages || [])
        ].filter(Boolean);

        await Promise.allSettled(
            images.map(imageUrl => removeImage(imageUrl))
        );

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Delete Product"
        })

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully."
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getProductBySlug = async (req, res) => {
    try {
        const { slug, language } = req.params;

        if (!slug?.trim() || !language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language and slug both are required."
            });
        }

        const selectedLanguage = language.toLowerCase().trim();

        const product = await Product.findOne({
            slug: slug.trim(),
            language: language?.trim()
        })
            .populate({
                path: "categoryId",
                select: "_id slug seo"
            })
            .lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        return res.status(200).json({
            success: true,
            product
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getProducts = async (req, res) => {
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

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (typeof search === "string" && search.trim()) {
            filter.$or = [
                {
                    name: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    slug: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    title: {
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

        filter.language = language.toLowerCase().trim()

        const [products, total] = await Promise.all([
            Product.find(filter)
                .select(`
                    _id
                    categoryId
                    slug
                    name
                    rating
                    featuredImage
                    galleryImages
                    status
                    seo
                    ${selectedLanguage}
                `)
                .populate({
                    path: "categoryId",
                    select: "_id slug seo"
                })
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            Product.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: products.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            products
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const updateStatus = async (req, res) => {
    try {
        const { productId } = req.body;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!productId?.trim()) {
            return res.status(400).json({ success: false, message: "Product Id is required." });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found." });
        }

        product.status = !product.status

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Update Product Status"
        })

        return res.status(200).json({ success: true, message: "Product status successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const getProductsByAdmin = async (req, res) => {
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
                { name: searchRegex },
                { slug: searchRegex },
                { title: searchRegex }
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
                const category = await ProductCategory.findById(categoryId)
                    .select("relateCategoryId")
                    .lean();

                if (!category) {
                    return res.status(404).json({
                        success: false,
                        message: "Product category not found."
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

        const [result] = await Product.aggregate([
            {
                $match: filter
            },
            {
                $sort: {
                    createdAt: -1
                }
            },
            {
                $facet: {
                    products: [
                        {
                            $skip: (currentPage - 1) * perPage
                        },
                        {
                            $limit: perPage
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
            message: "Products fetched successfully.",
            products: result.products,
            pagination: {
                total,
                page: currentPage,
                limit: perPage,
                totalPages: Math.ceil(total / perPage)
            }
        });

    } catch (err) {
        console.error("Get Products By Admin Error:", err);

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};




