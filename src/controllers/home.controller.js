
import mongoose from "mongoose";
import Home from "../models/home.model.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";

const LANGUAGE_FIELDS = [
    "english",
    "arabic",
    "farsi",
    "french",
    "malay",
    "postuguese",
    "russian",
    "spainsh",
    "uzbek",
];

const CATEGORY_FILE_PATTERN = /^([a-z]+)_category_(\d+)$/;
const CLOUDINARY_FOLDER = "home/categories";

const parseJSON = (value) => {
    if (typeof value !== "string") return value;

    try {
        return JSON.parse(value);
    } catch {
        throw new Error("Invalid JSON format.");
    }
};

const toPlainObject = (value) => {
    if (!value) return {};

    return typeof value.toObject === "function"
        ? value.toObject()
        : value;
};

const getLanguageFromHome = (home, language) => {
    if (!home) return {};

    return toPlainObject(
        typeof home.get === "function"
            ? home.get(language)
            : home[language]
    );
};

const isValidId = (id) => mongoose.isValidObjectId(id);

const handleError = (res, error) => {
    console.error("Home API Error:", error);

    const clientError =
        error.name === "ValidationError" ||
        error.name === "CastError" ||
        /required|invalid|must be|array/i.test(error.message || "");

    return res.status(clientError ? 400 : 500).json({
        success: false,
        message: error.message || "Something went wrong.",
    });
};

const sendNotFound = (res) =>
    res.status(404).json({
        success: false,
        message: "Home content not found.",
    });

const getLanguages = (body, required = false) => {
    const languages = {};

    for (const language of LANGUAGE_FIELDS) {
        const rawData = body[language];

        if (rawData === undefined) {
            if (required) {
                throw new Error(`${language} content is required.`);
            }

            continue;
        }

        const data = parseJSON(rawData);

        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error(`${language} content must be an object.`);
        }

        const trendingCategory = data.trendingcategory;

        if (
            trendingCategory !== undefined &&
            (
                !trendingCategory ||
                typeof trendingCategory !== "object" ||
                Array.isArray(trendingCategory)
            )
        ) {
            throw new Error(
                `${language} trendingcategory must be an object.`
            );
        }

        if (
            trendingCategory?.category !== undefined &&
            !Array.isArray(trendingCategory.category)
        ) {
            throw new Error(`${language} category must be an array.`);
        }

        if (
            data.reviews !== undefined &&
            !Array.isArray(data.reviews)
        ) {
            throw new Error(`${language} reviews must be an array.`);
        }

        languages[language] = data;
    }

    return languages;
};

const getUploadedCategoryFiles = (files = []) => {
    const uploadedFiles = {};

    for (const file of files) {
        const match = file.fieldname?.match(CATEGORY_FILE_PATTERN);

        if (!match) continue;

        const [, language, index] = match;

        if (!LANGUAGE_FIELDS.includes(language)) continue;

        uploadedFiles[`${language}_${index}`] = file;
    }

    return uploadedFiles;
};

const uploadImage = async (file) => {
    const result = await uploadToCloudinary(
        file.buffer,
        CLOUDINARY_FOLDER
    );

    if (!result?.secure_url) {
        throw new Error("Category image upload failed.");
    }

    return result.secure_url;
};

const uploadCategoryImages = async (files = []) => {
    const uploadedFiles = getUploadedCategoryFiles(files);

    const entries = await Promise.all(
        Object.entries(uploadedFiles).map(async ([key, file]) => [
            key,
            await uploadImage(file),
        ])
    );

    return Object.fromEntries(entries);
};

const mergeCategoryImages = ({
    languages,
    imageUrls,
    existingHome = null,
}) => {
    const result = {};

    for (const [language, incomingData] of Object.entries(languages)) {
        const existingLanguage = getLanguageFromHome(
            existingHome,
            language
        );

        const existingTrending =
            existingLanguage.trendingcategory || {};

        const incomingTrending =
            incomingData.trendingcategory || {};

        const trendingCategory = {
            ...existingTrending,
            ...incomingTrending,
        };

        if (Array.isArray(incomingTrending.category)) {
            trendingCategory.category =
                incomingTrending.category.map((category, index) => ({
                    ...category,
                    image:
                        imageUrls[`${language}_${index}`] ||
                        category.image ||
                        existingTrending.category?.[index]?.image ||
                        "",
                }));
        }

        result[language] = {
            ...existingLanguage,
            ...incomingData,
            trendingcategory: trendingCategory,
        };

        if (
            incomingData.reviews === undefined &&
            existingLanguage.reviews !== undefined
        ) {
            result[language].reviews = existingLanguage.reviews;
        }
    }

    return result;
};

const applyImageOnlyUpdates = ({
    updateData,
    imageUrls,
    languages,
    home,
}) => {
    for (const [key, imageUrl] of Object.entries(imageUrls)) {
        const [language, indexValue] = key.split("_");
        const categoryIndex = Number(indexValue);

        if (languages[language]) {
            const categories =
                languages[language].trendingcategory?.category;

            if (!Array.isArray(categories)) {
                throw new Error(
                    `${language} category array is required when uploading its category image.`
                );
            }

            if (categoryIndex >= categories.length) {
                throw new Error(
                    `Category index ${categoryIndex} does not exist in ${language}.`
                );
            }

            continue;
        }

        const existingLanguage = getLanguageFromHome(
            home,
            language
        );

        const existingTrending =
            existingLanguage.trendingcategory || {};

        const existingCategories =
            existingTrending.category || [];

        if (!existingCategories[categoryIndex]) {
            throw new Error(
                `Category index ${categoryIndex} does not exist in ${language}.`
            );
        }

        updateData[language] = {
            ...existingLanguage,
            trendingcategory: {
                ...existingTrending,
                category: existingCategories.map((category, index) =>
                    index === categoryIndex
                        ? { ...category, image: imageUrl }
                        : category
                ),
            },
        };
    }
};

export const addHome = async (req, res) => {
    try {
        const languages = getLanguages(req.body, true);
        const imageUrls = await uploadCategoryImages(req.files);

        const homeData = mergeCategoryImages({
            languages,
            imageUrls,
        });

        const home = await Home.create(homeData);

        return res.status(201).json({
            success: true,
            message: "Home content added successfully.",
            home,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const updateHome = async (req, res) => {
    try {
        const { homeId } = req.params;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID.",
            });
        }

        const home = await Home.findById(homeId);

        if (!home) return sendNotFound(res);

        const languages = getLanguages(req.body);
        const imageUrls = await uploadCategoryImages(req.files);

        if (
            !Object.keys(languages).length &&
            !Object.keys(imageUrls).length
        ) {
            return res.status(400).json({
                success: false,
                message: "No update data provided.",
            });
        }

        const updateData = mergeCategoryImages({
            languages,
            imageUrls,
            existingHome: home,
        });

        applyImageOnlyUpdates({
            updateData,
            imageUrls,
            languages,
            home,
        });

        const updatedHome = await Home.findByIdAndUpdate(
            homeId,
            { $set: updateData },
            {
                new: true,
                runValidators: true,
            }
        ).lean();

        return res.status(200).json({
            success: true,
            message: "Home content updated successfully.",
            home: updatedHome,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const deleteHome = async (req, res) => {
    try {
        const { homeId } = req.params;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID.",
            });
        }

        const home = await Home.findByIdAndDelete(homeId);

        if (!home) return sendNotFound(res);

        return res.status(200).json({
            success: true,
            message: "Home content deleted successfully.",
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const getHome = async (req, res) => {
    try {
        const { homeId } = req.params;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID.",
            });
        }

        const home = await Home.findById(homeId).lean();

        if (!home) return sendNotFound(res);

        return res.status(200).json({
            success: true,
            home,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export const getHomes = async (req, res) => {
    try {
        const page = Math.max(
            1,
            Number.parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(
                1,
                Number.parseInt(req.query.limit, 10) || 10
            )
        );

        const skip = (page - 1) * limit;

        const [homes, total] = await Promise.all([
            Home.find()
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Home.countDocuments(),
        ]);

        return res.status(200).json({
            success: true,
            count: homes.length,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            homes,
        });
    } catch (error) {
        return handleError(res, error);
    }
};
