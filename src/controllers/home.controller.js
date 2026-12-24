
import mongoose from "mongoose";
import Home from "../models/home.model.js";
import {
    uploadToCloudinary,
    deleteFromCloudinary
} from "../utils/cloudinary.js";
import Log from "../models/log.model.js";

const CLOUDINARY_FOLDER = "home/categories";
const CATEGORY_FILE_PATTERN = /^category_(\d+)$/;

const parseJSON = (value, fallback = undefined) => {
    if (value === undefined) return fallback;
    if (typeof value !== "string") return value;

    try {
        return JSON.parse(value);
    } catch {
        throw new Error("Invalid JSON format.");
    }
};

const isValidId = (id) => mongoose.isValidObjectId(id);

const handleError = (res, error) => {
    console.error("Home API Error:", error);

    const clientError =
        error.name === "ValidationError" ||
        error.name === "CastError" ||
        error.code === 11000 ||
        /required|invalid|must be|array|object/i.test(error.message || "");

    return res.status(
        error.code === 11000 ? 409 : clientError ? 400 : 500
    ).json({
        success: false,
        message: error.code === 11000
            ? "Home content already exists."
            : error.message || "Something went wrong."
    });
};

const sendNotFound = (res) => {
    return res.status(404).json({
        success: false,
        message: "Home content not found."
    });
};

const getPublicId = (imageUrl) => {
    if (!imageUrl) return null;

    try {
        const pathname = new URL(imageUrl).pathname;
        const uploadIndex = pathname.indexOf("/upload/");

        if (uploadIndex === -1) return null;

        let publicId = pathname
            .substring(uploadIndex + 8)
            .replace(/^v\d+\//, "");

        publicId = publicId.replace(/\.[^/.]+$/, "");

        return publicId || null;
    } catch {
        return null;
    }
};

const deleteImage = async (imageUrl) => {
    const publicId = getPublicId(imageUrl);

    if (!publicId) return;

    await deleteFromCloudinary(publicId);
};

const deleteImages = async (images = []) => {
    const uniqueImages = [...new Set(images.filter(Boolean))];

    const results = await Promise.allSettled(
        uniqueImages.map(deleteImage)
    );

    results.forEach((result) => {
        if (result.status === "rejected") {
            console.error(
                "Cloudinary Image Deletion Error:",
                result.reason
            );
        }
    });
};

const uploadCategoryImages = async (files = []) => {
    const uploadedFiles = files.filter((file) =>
        CATEGORY_FILE_PATTERN.test(file.fieldname || "")
    );

    const imageUrls = {};
    const uploadedImages = [];

    try {
        for (const file of uploadedFiles) {
            if (!file.buffer) {
                throw new Error(
                    `Image buffer missing for ${file.fieldname}.`
                );
            }

            const [, index] = file.fieldname.match(
                CATEGORY_FILE_PATTERN
            );

            const result = await uploadToCloudinary(
                file.buffer,
                CLOUDINARY_FOLDER
            );

            if (!result?.secure_url) {
                throw new Error(
                    `Image upload failed for ${file.fieldname}.`
                );
            }

            imageUrls[index] = result.secure_url;
            uploadedImages.push(result.secure_url);
        }

        return {
            imageUrls,
            uploadedImages
        };
    } catch (error) {
        await deleteImages(uploadedImages);
        throw error;
    }
};

const mergeCategoryImages = ({
    categories = [],
    imageUrls = {},
    existingCategories = []
}) => {
    return categories.map((category, index) => ({
        ...category,
        image:
            imageUrls[index] ||
            category.image ||
            existingCategories[index]?.image ||
            ""
    }));
};

const validateHomeData = (data) => {
    if (
        data.trendingcategory !== undefined &&
        (
            !data.trendingcategory ||
            typeof data.trendingcategory !== "object" ||
            Array.isArray(data.trendingcategory)
        )
    ) {
        throw new Error("Trending category must be an object.");
    }

    if (
        data.trendingcategory?.category !== undefined &&
        !Array.isArray(data.trendingcategory.category)
    ) {
        throw new Error("Category must be an array.");
    }

    if (
        data.reviews !== undefined &&
        !Array.isArray(data.reviews)
    ) {
        throw new Error("Reviews must be an array.");
    }
};

const getCategoryImages = (categories = []) => {
    if (!Array.isArray(categories)) return [];

    return categories
        .map((category) => category?.image)
        .filter(Boolean);
};

const createLog = async ({ name, email, userId, action }) => {
    try {
        await Log.create({
            name,
            email,
            userId,
            action
        });
    } catch (error) {
        console.error("Home Log Creation Error:", error);
    }
};

export const addHome = async (req, res) => {
    let uploadedImages = [];
    let databaseUpdated = false;

    try {
        const {
            language,
            languageId,
            trendingcategory,
            reviews,
            status
        } = req.body;

        const { name, email, _id } = req.user;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        if (!isValidId(languageId)) {
            return res.status(400).json({
                success: false,
                message: "Valid language ID is required."
            });
        }

        const homeData = {
            language: language.trim(),
            languageId
        };

        if (status !== undefined) {
            if (!["true", "false"].includes(String(status))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            homeData.status = status === true || status === "true";
        }

        if (trendingcategory !== undefined) {
            homeData.trendingcategory = parseJSON(trendingcategory);
        }

        if (reviews !== undefined) {
            homeData.reviews = parseJSON(reviews);
        }

        validateHomeData(homeData);

        const { imageUrls, uploadedImages: newImages } =
            await uploadCategoryImages(req.files);

        uploadedImages = newImages;

        if (Object.keys(imageUrls).length) {
            if (!Array.isArray(homeData.trendingcategory?.category)) {
                throw new Error(
                    "Category array is required when uploading category images."
                );
            }

            if (
                Object.keys(imageUrls).some(
                    (index) => !homeData.trendingcategory.category[Number(index)]
                )
            ) {
                throw new Error("Category index does not exist.");
            }

            homeData.trendingcategory.category = mergeCategoryImages({
                categories: homeData.trendingcategory.category,
                imageUrls
            });
        }

        const home = await Home.create(homeData);
        databaseUpdated = true;

        await createLog({
            name,
            email,
            userId: _id,
            action: "Add Home Data"
        });

        return res.status(201).json({
            success: true,
            message: "Home content added successfully.",
            home
        });
    } catch (error) {
        if (!databaseUpdated) {
            await deleteImages(uploadedImages);
        }

        return handleError(res, error);
    }
};

export const updateHome = async (req, res) => {
    let uploadedImages = [];
    let databaseUpdated = false;

    try {
        const { homeId } = req.params;
        const { name, email, _id } = req.user;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID."
            });
        }

        const home = await Home.findById(homeId);

        if (!home) {
            return sendNotFound(res);
        }

        const {
            language,
            languageId,
            trendingcategory,
            reviews,
            status
        } = req.body;

        const updateData = {};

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

        if (status !== undefined) {
            if (!["true", "false"].includes(String(status))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            updateData.status = status === true || status === "true";
        }

        const existingTrending =
            home.trendingcategory?.toObject?.() ||
            home.trendingcategory ||
            {};

        const existingCategories =
            existingTrending.category || [];

        const oldCategoryImages = getCategoryImages(existingCategories);

        if (trendingcategory !== undefined) {
            const parsedTrending = parseJSON(trendingcategory);

            if (
                !parsedTrending ||
                typeof parsedTrending !== "object" ||
                Array.isArray(parsedTrending)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Trending category must be an object."
                });
            }

            const incomingCategories = parsedTrending.category;

            if (
                incomingCategories !== undefined &&
                !Array.isArray(incomingCategories)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Category must be an array."
                });
            }

            if (!Array.isArray(existingCategories)) {
                throw new Error("Existing category must be an array.");
            }

            const { imageUrls, uploadedImages: newImages } =
                await uploadCategoryImages(req.files);

            uploadedImages.push(...newImages);

            if (
                incomingCategories === undefined &&
                Object.keys(imageUrls).length
            ) {
                throw new Error(
                    "Category array is required when uploading category images."
                );
            }

            updateData.trendingcategory = {
                ...existingTrending,
                ...parsedTrending
            };

            if (incomingCategories !== undefined) {
                if (
                    Object.keys(imageUrls).some(
                        (index) => !incomingCategories[Number(index)]
                    )
                ) {
                    throw new Error("Category index does not exist.");
                }

                updateData.trendingcategory.category =
                    mergeCategoryImages({
                        categories: incomingCategories,
                        imageUrls,
                        existingCategories
                    });
            }
        } else if (req.files?.length) {
            if (!Array.isArray(existingCategories)) {
                throw new Error("Existing category must be an array.");
            }

            const { imageUrls, uploadedImages: newImages } =
                await uploadCategoryImages(req.files);

            uploadedImages.push(...newImages);

            if (
                Object.keys(imageUrls).some(
                    (index) => !existingCategories[Number(index)]
                )
            ) {
                throw new Error("Category index does not exist.");
            }

            updateData.trendingcategory = {
                ...existingTrending,
                category: mergeCategoryImages({
                    categories: existingCategories,
                    imageUrls,
                    existingCategories
                })
            };
        }

        if (reviews !== undefined) {
            updateData.reviews = parseJSON(reviews);

            if (!Array.isArray(updateData.reviews)) {
                return res.status(400).json({
                    success: false,
                    message: "Reviews must be an array."
                });
            }
        }

        if (!Object.keys(updateData).length) {
            return res.status(400).json({
                success: false,
                message: "No update data provided."
            });
        }

        validateHomeData(updateData);

        const updatedHome = await Home.findByIdAndUpdate(
            homeId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        ).lean();

        if (!updatedHome) {
            throw new Error("Home content update failed.");
        }

        databaseUpdated = true;

        const newCategoryImages = getCategoryImages(
            updatedHome.trendingcategory?.category
        );

        const retainedImages = new Set(newCategoryImages);

        const replacedImages = oldCategoryImages.filter(
            (image) => !retainedImages.has(image)
        );

        await deleteImages(replacedImages);

        await createLog({
            name,
            email,
            userId: _id,
            action: `Update Home Data ${homeId}`
        });

        return res.status(200).json({
            success: true,
            message: "Home content updated successfully.",
            home: updatedHome
        });
    } catch (error) {
        if (!databaseUpdated) {
            await deleteImages(uploadedImages);
        }

        return handleError(res, error);
    }
};

export const deleteHome = async (req, res) => {
    try {
        const { homeId } = req.params;
        const { name, email, _id } = req.user;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID."
            });
        }

        const home = await Home.findByIdAndDelete(homeId);

        if (!home) {
            return sendNotFound(res);
        }

        const categoryImages = getCategoryImages(
            home.trendingcategory?.category
        );

        await deleteImages(categoryImages);

        await createLog({
            name,
            email,
            userId: _id,
            action: `Delete Home Data ${homeId}`
        });

        return res.status(200).json({
            success: true,
            message: "Home content deleted successfully."
        });
    } catch (error) {
        return handleError(res, error);
    }
};


export const getHome = async (req, res) => {
    try {
        const language = req.query.language;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        const home = await Home.aggregate([
            {
                $match: {
                    language: language.trim().toLowerCase(),
                    status: true
                }
            },
            {
                $project: {
                    language: 1,
                    languageId: 1,
                    reviews: 1,
                    trendingcategory: {
                        description: "$trendingcategory.description",
                        category: {
                            $filter: {
                                input: {
                                    $ifNull: ["$trendingcategory.category", []]
                                },
                                as: "category",
                                cond: {
                                    $eq: ["$$category.status", true]
                                }
                            }
                        }
                    }
                }
            }
        ]);

        if (!home.length) {
            return sendNotFound(res);
        }

        return res.status(200).json({
            success: true,
            message: "Home data fetched successfully.",
            home: home
        });
    } catch (error) {
        return handleError(res, error);
    }
};


export const getHomeByAdmin = async (req, res) => {
    try {
        const { language, status } = req.query;

        const filter = {};

        if (language?.trim()) {
            filter.language = language.trim();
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

        const home = await Home.find(filter)
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            message: "Home data fetched successfully.",
            count: home.length,
            home
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const updateCategoryStatus = async (req, res) => {
    try {
        const { homeId, categoryId } = req.body;
        const { name, email, _id } = req.user;

        if (!isValidId(homeId) || !isValidId(categoryId)) {
            return res.status(400).json({
                success: false,
                message: "Valid home ID and category ID are required."
            });
        }

        const home = await Home.findById(homeId);

        if (!home) {
            return sendNotFound(res);
        }

        const categories = home.trendingcategory?.category || [];

        if (!categories.length) {
            return res.status(404).json({
                success: false,
                message: "Category data not found."
            });
        }

        const category = categories.id(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found."
            });
        }

        category.status = !category.status;

        await home.save();

        await createLog({
            name,
            email,
            userId: _id,
            action: `Update Home Category Status: ${categoryId}`
        });

        return res.status(200).json({
            success: true,
            message: "Category status updated successfully.",
            status: category.status
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const updateHomeStatus = async (req, res) => {
    try {
        const { homeId } = req.params;
        const { name, email, _id } = req.user;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Valid home ID is required."
            });
        }

        const home = await Home.findById(homeId);

        if (!home) {
            return sendNotFound(res);
        }

        home.status = !home.status;

        await home.save();

        await createLog({
            name,
            email,
            userId: _id,
            action: `Update Home Status: ${homeId}`
        });

        return res.status(200).json({
            success: true,
            message: "Home status updated successfully.",
            status: home.status
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const addReview = async (req, res) => {
    try {
        const {
            name,
            rating,
            review,
            country,
            homeId
        } = req.body;

        if (
            !name?.trim() ||
            rating === undefined ||
            !review?.trim() ||
            !country?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, rating, review and country are required."
            });
        }

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Valid home ID is required."
            });
        }

        const numericRating = Number(rating);

        if (
            !Number.isFinite(numericRating) ||
            numericRating < 1 ||
            numericRating > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5."
            });
        }

        const home = await Home.findById(homeId);

        if (!home) {
            return sendNotFound(res);
        }

        home.reviews.push({
            name: name.trim(),
            rating: numericRating,
            review: review.trim(),
            country: country.trim()
        });

        await home.save();

        return res.status(201).json({
            success: true,
            message: "Review added successfully.",
            reviews: home.reviews
        });
    } catch (error) {
        return handleError(res, error);
    }
};
