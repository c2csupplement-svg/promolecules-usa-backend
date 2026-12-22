
import mongoose from "mongoose";
import Home from "../models/home.model.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";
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

const sendNotFound = (res) =>
    res.status(404).json({
        success: false,
        message: "Home content not found."
    });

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

const uploadCategoryImages = async (files = []) => {
    const uploadedFiles = files.filter(file =>
        CATEGORY_FILE_PATTERN.test(file.fieldname || "")
    );

    const results = await Promise.all(
        uploadedFiles.map(async file => {
            const [, index] = file.fieldname.match(
                CATEGORY_FILE_PATTERN
            );

            const result = await uploadToCloudinary(
                file.buffer,
                CLOUDINARY_FOLDER
            );

            if (!result?.secure_url) {
                throw new Error("Category image upload failed.");
            }

            return {
                index: Number(index),
                image: result.secure_url
            };
        })
    );

    return Object.fromEntries(
        results.map(({ index, image }) => [index, image])
    );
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

export const addHome = async (req, res) => {
    try {
        const {
            language,
            languageId,
            trendingcategory,
            reviews,
        } = req.body;

        const {name, email, _id} = req?.user

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        if (!languageId || !isValidId(languageId)) {
            return res.status(400).json({
                success: false,
                message: "Valid language Id is required."
            });
        }

        const homeData = {
            language: language.trim(),
            languageId
        };

        if (trendingcategory !== undefined) {
            homeData.trendingcategory = parseJSON(trendingcategory);
        }

        if (reviews !== undefined) {
            homeData.reviews = parseJSON(reviews);
        }

        validateHomeData(homeData);

        const imageUrls = await uploadCategoryImages(req.files);

        if (Object.keys(imageUrls).length) {
            if (!homeData.trendingcategory?.category) {
                throw new Error(
                    "Category array is required when uploading category images."
                );
            }

            homeData.trendingcategory.category = mergeCategoryImages({
                categories: homeData.trendingcategory.category,
                imageUrls
            });
        }

        const home = await Home.create(homeData);

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: "Add Home Data"
        })

        return res.status(201).json({
            success: true,
            message: "Home content added successfully.",
            home
        });

    } catch (error) {
        return handleError(res, error);
    }
};


export const updateHome = async (req, res) => {
    const uploadedImages = [];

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
            reviews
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

        const existingTrending =
            home.trendingcategory?.toObject?.() ||
            home.trendingcategory ||
            {};

        const existingCategories =
            existingTrending.category || [];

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

            const imageUrls = await uploadCategoryImages(req.files);

            Object.values(imageUrls).forEach(url => {
                if (url) uploadedImages.push(url);
            });

            if (
                incomingCategories === undefined &&
                Object.keys(imageUrls).length
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Category array is required when uploading category images."
                });
            }

            updateData.trendingcategory = {
                ...existingTrending,
                ...parsedTrending
            };

            if (incomingCategories !== undefined) {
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

            const imageUrls = await uploadCategoryImages(req.files);

            Object.values(imageUrls).forEach(url => {
                if (url) uploadedImages.push(url);
            });

            if (
                Object.keys(imageUrls).some(
                    index => !existingCategories[Number(index)]
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Category index does not exist."
                });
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

        await Log.create({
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
        await Promise.allSettled(
            uploadedImages.map(removeImage)
        );

        return handleError(res, error);
    }
};

export const deleteHome = async (req, res) => {
    try {
        const { homeId } = req.params;
        const {name, email, _id} = req?.user;

        if (!isValidId(homeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid home ID."
            });
        }

        const home = await Home.findByIdAndDelete(homeId);

        if (!home) return sendNotFound(res);

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: `Delete home data ${homeId}`
        })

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
        const { language } = req.body;

        if (!language?.trim()) {
            return res.status(400).json({ success: false, message: "Language is required." });
        }

        const homeData = await Home.findOne({ language: language, status: true });

        if (!homeData) {
            return res.status(404).json({ success: false, message: "Home data not found." });
        }

        return res.status(200).json({ success: false, home: homeData })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const getHomeByAdmin = async (req, res) => {
    try {
        const { language } = req.body;

        let filter = {};

        if(language){
            filter.language = language
        }

        const homeData = await Home.find(filter);

        if (homeData.length === 0) {
            return res.status(404).json({ success: false, message: "Home data not found." });
        }

        return res.status(200).json({ success: false, home: homeData })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const updateCategoryStatus = async (req, res) => {
    try {
        const { homeId, categoryId } = req.body;
        const {name, email, _id} = req?.user;

        if (!homeId?.trim() || !categoryId?.trim()) {
            return res.status(400).json({ success: false, message: "Home and category id both are required." });
        }

        const homeData = await Home.findById(homeId);

        if (!homeData) {
            return res.status(404).json({ success: false, message: "Home data not found." });
        }

        const categoryData = homeData.trendingcategory?.category;

        if (!categoryData.length === 0) {
            return res.status(404).json({ success: false, message: "Category data not found." });
        }

        const changeflag = false

        for (let i = 0; i < categoryData.length; i++) {
            if (categoryData[i]._id === categoryId) {
                categoryData[i].status = !categoryData[i].status;
                changeflag = true;
                break
            }
        }

        if (!changeflag) {
            return res.status(404).json({ success: false, message: "Category not found." })
        }

        homeData.trendingcategory.category = categoryData;

        await homeData.save();

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: `Update home Data category: ${categoryId}`
        })

        return res.status(200).json({success:false, message:"Status update successfully"})
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateHomeStatus = async (req, res) => {
    try{
        const {homeId} = req.params;
        const {name, email, _id} = req?.user;

        if(!homeId?.trim()){
            return res.status(400).json({success:false, message: "Home Id is required."});
        }

        const homeData = await Home.findById(homeId);

        if(!homeData){
            return res.status(404).json({success:false, message: "Home data not found."});
        }

        homeData.status = !homeData.status;

        await homeData.save();

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: `Update Status of home data: ${homeId}`
        })

        return res.status(200).json({success:false, message: "Status update successfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}

