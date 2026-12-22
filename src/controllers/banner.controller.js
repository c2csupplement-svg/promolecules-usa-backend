
import mongoose from "mongoose";
import Banner from "../models/banner.model.js";
import {
    uploadToCloudinary,
    deleteFromCloudinary
} from "../utils/cloudinary.js";
import Log from "../models/log.model.js"

const CLOUDINARY_FOLDER = "banners";

const isValidId = (id) => mongoose.isValidObjectId(id);

const getPublicId = (imageUrl) => {
    if (!imageUrl) return null;

    const match = imageUrl.match(
        /\/upload\/(?:v\d+\/)?(.+)\.[^/.]+$/
    );

    return match?.[1] || null;
};

const uploadImage = async (file) => {
    const result = await uploadToCloudinary(
        file.buffer,
        CLOUDINARY_FOLDER
    );

    if (!result?.secure_url) {
        throw new Error("Banner image upload failed.");
    }

    return result.secure_url;
};

const removeImage = async (imageUrl) => {
    const publicId = getPublicId(imageUrl);

    if (publicId) {
        await deleteFromCloudinary(publicId);
    }
};

const handleError = (res, err) => {
    console.error("Banner API Error:", err);

    const clientError =
        err.name === "ValidationError" ||
        err.name === "CastError" ||
        err instanceof SyntaxError ||
        /required|invalid|must be/i.test(err.message || "");

    return res.status(
        err.code === 11000 ? 409 : clientError ? 400 : 500
    ).json({
        success: false,
        message: err.message || "Something went wrong."
    });
};

export const addBanner = async (req, res) => {
    const uploadedImages = [];

    try {
        const {
            link,
            status,
            language,
            languageId,
            heading,
            title
        } = req.body;

        const {name, email, _id} = req?.user;

        const desktopImage = req.files?.desktop?.[0];
        const mobileImage = req.files?.mobile?.[0];

        if (!desktopImage || !mobileImage) {
            return res.status(400).json({
                success: false,
                message: "Desktop and mobile images are required."
            });
        }

        if (
            !language?.trim() ||
            !languageId ||
            !isValidId(languageId) ||
            !heading?.trim() ||
            !title?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid language, languageId, heading and title are required."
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

        const [desktopUrl, mobileUrl] = await Promise.all([
            uploadImage(desktopImage),
            uploadImage(mobileImage)
        ]);

        uploadedImages.push(desktopUrl, mobileUrl);

        const banner = await Banner.create({
            link: link?.trim() || null,
            desktop: desktopUrl,
            mobile: mobileUrl,
            language: language.trim(),
            languageId,
            heading: heading.trim(),
            title: title.trim(),
            status: status === undefined
                ? true
                : status === true || status === "true"
        });

        await Log.create({
            name: name,
            email: email,
            userId: _id,
            action: "Add Banner"
        })

        return res.status(201).json({
            success: true,
            message: "Banner added successfully.",
            banner
        });

    } catch (err) {
        await Promise.allSettled(
            uploadedImages.map(removeImage)
        );

        return handleError(res, err);
    }
};

export const updateBanner = async (req, res) => {
    const uploadedImages = [];

    try {
        const { bannerId } = req.params;
        const {name, email, _id} = req?.user;

        if (!isValidId(bannerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid banner ID."
            });
        }

        const banner = await Banner.findById(bannerId);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        const {
            link,
            status,
            language,
            languageId,
            heading,
            title
        } = req.body;

        const updateData = {};

        if (link !== undefined) {
            updateData.link = link?.trim() || null;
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

        if (heading !== undefined) {
            if (!heading?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Heading is required."
                });
            }

            updateData.heading = heading.trim();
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

        const desktopImage = req.files?.desktop?.[0];
        const mobileImage = req.files?.mobile?.[0];

        const oldImages = [];

        if (desktopImage) {
            const desktopUrl = await uploadImage(desktopImage);

            uploadedImages.push(desktopUrl);
            updateData.desktop = desktopUrl;
            oldImages.push(banner.desktop);
        }

        if (mobileImage) {
            const mobileUrl = await uploadImage(mobileImage);

            uploadedImages.push(mobileUrl);
            updateData.mobile = mobileUrl;
            oldImages.push(banner.mobile);
        }

        if (!Object.keys(updateData).length) {
            return res.status(400).json({
                success: false,
                message: "No update data provided."
            });
        }

        const updatedBanner = await Banner.findByIdAndUpdate(
            bannerId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        await Promise.allSettled(
            oldImages.filter(Boolean).map(removeImage)
        );

        return res.status(200).json({
            success: true,
            message: "Banner updated successfully.",
            banner: updatedBanner
        });

    } catch (err) {
        await Promise.allSettled(
            uploadedImages.map(removeImage)
        );

        return handleError(res, err);
    }
};

export const deleteBanner = async (req, res) => {
    try {
        const { bannerId } = req.params;

        if (!isValidId(bannerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid banner ID."
            });
        }

        const banner = await Banner.findByIdAndDelete(bannerId);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        await Promise.allSettled(
            [banner.desktop, banner.mobile]
                .filter(Boolean)
                .map(removeImage)
        );

        return res.status(200).json({
            success: true,
            message: "Banner deleted successfully."
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBanner = async (req, res) => {
    try {
        const { bannerId } = req.params;

        if (!isValidId(bannerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid banner ID."
            });
        }

        const banner = await Banner.findById(bannerId).lean();

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Banner fetched successfully.",
            banner
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBanners = async (req, res) => {
    try {

        if (!isValidId(bannerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid banner ID."
            });
        }

        const banner = await Banner.find({status: true}).lean();

        if (banner.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Banner fetched successfully.",
            banner
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const getBannersBYAdmin = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            status,
            language,
            languageId
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (search?.trim()) {
            const searchRegex = new RegExp(
                search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { link: searchRegex },
                { heading: searchRegex },
                { title: searchRegex }
            ];
        }

        if (language?.trim()) {
            filter.language = language.trim();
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

        if (status !== undefined && status !== "") {
            if (!["true", "false"].includes(String(status))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status value."
                });
            }

            filter.status = status === true || status === "true";
        }

        const [result] = await Banner.aggregate([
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
                    banners: [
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
            message: "Banners fetched successfully.",
            count: result.banners.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            banners: result.banners
        });

    } catch (err) {
        return handleError(res, err);
    }
};

export const updateBannerStatus = async (req, res) => {
    try {
        const { bannerId } = req.params;

        if (!isValidId(bannerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid banner ID."
            });
        }

        const banner = await Banner.findOneAndUpdate(
            { _id: bannerId },
            [
                {
                    $set: {
                        status: { $not: "$status" }
                    }
                }
            ],
            {
                new: true
            }
        );

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Banner status updated successfully.",
            status: banner.status
        });

    } catch (err) {
        return handleError(res, err);
    }
};
