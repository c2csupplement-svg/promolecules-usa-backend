
import Distributor from "../models/distributor.model.js";
import { supabase } from "../config/supabase.config.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";

const parseJSON = (value, fallback = {}) => {
    if (!value) return fallback;
    return typeof value === "string" ? JSON.parse(value) : value;
};

const uploadBrochure = async (file, folder) => {
    if (!file) return null;

    const fileName = `${folder}/${Date.now()}-${file.originalname}`;

    const { data, error } = await supabase.storage
        .from("distributor")
        .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            upsert: false,
        });

    if (error) throw new Error(error.message);

    const { data: publicData } = supabase.storage
        .from("distributor")
        .getPublicUrl(data.path);

    return publicData.publicUrl;
};


export const addDistributorLanguage = async (req, res) => {
    try {
        const { video, language, faq, reviews } = req.body;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required.",
            });
        }

        const brochure = req.files?.brochure?.[0];
        const banner = req.files?.banner?.[0];

        if (!brochure || !banner) {
            return res.status(400).json({
                success: false,
                message: `${language} brochure and banner are required.`,
            });
        }

        const videos = parseJSON(video, []);
        const faqData = parseJSON(faq, []);
        const reviewsData = parseJSON(reviews, []);

        if (
            !Array.isArray(videos) ||
            !Array.isArray(faqData) ||
            !Array.isArray(reviewsData)
        ) {
            return res.status(400).json({
                success: false,
                message: "Video, FAQ and reviews must be arrays.",
            });
        }

        const [brochureUrl, bannerUrl] = await Promise.all([
            uploadBrochure(brochure, `${language}/brochure`),
            uploadToCloudinary(banner, "distributor/banners"),
        ]);

        const distributor = await Distributor.create({
            distributor: {
                language: language.trim().toLowerCase(),
                brochure: brochureUrl,
                banner: bannerUrl.secure_url,
                faq: faqData,
                reviews: reviewsData,
                video: videos,
            },
        });

        return res.status(201).json({
            success: true,
            message: "Distributor language added successfully.",
            data: distributor,
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};


export const getDistributorLanguage = async (req, res) => {
    try {
        const { id } = req.params;
        const { language } = req.query;

        let distributor;

        if (id) {
            distributor = await Distributor.findById(id);
        } else if (language) {
            distributor = await Distributor.findOne({
                "distributor.language": language.trim().toLowerCase(),
            });
        } else {
            distributor = await Distributor.find().sort({ createdAt: -1 });
        }

        if (id || language) {
            if (!distributor) {
                return res.status(404).json({
                    success: false,
                    message: "Distributor data not found.",
                });
            }
        }

        return res.status(200).json({
            success: true,
            count: Array.isArray(distributor) ? distributor.length : 1,
            data: distributor,
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};


export const updateDistributorLanguage = async (req, res) => {
    try {
        const { id } = req.params;
        const { language, video, faq, reviews } = req.body;

        const distributor = await Distributor.findById(id);

        if (!distributor) {
            return res.status(404).json({
                success: false,
                message: "Distributor data not found.",
            });
        }

        const currentData = distributor.distributor;

        if (language?.trim()) {
            currentData.language = language.trim().toLowerCase();
        }

        const brochure = req.files?.brochure?.[0];
        const banner = req.files?.banner?.[0];

        const [brochureUrl, bannerUrl] = await Promise.all([
            brochure
                ? uploadBrochure(
                    brochure,
                    `${currentData.language}/brochure`
                )
                : Promise.resolve(null),

            banner
                ? uploadToCloudinary(
                    banner,
                    "distributor/banners"
                )
                : Promise.resolve(null),
        ]);

        if (brochureUrl) {
            currentData.brochure = brochureUrl;
        }

        if (bannerUrl) {
            currentData.banner = bannerUrl;
        }

        if (video !== undefined) {
            const videos = parseJSON(video, []);

            if (!Array.isArray(videos)) {
                return res.status(400).json({
                    success: false,
                    message: "Video must be an array.",
                });
            }

            currentData.video = videos;
        }

        if (faq !== undefined) {
            const faqData = parseJSON(faq, []);

            if (!Array.isArray(faqData)) {
                return res.status(400).json({
                    success: false,
                    message: "FAQ must be an array.",
                });
            }

            currentData.faq = faqData;
        }

        if (reviews !== undefined) {
            const reviewsData = parseJSON(reviews, []);

            if (!Array.isArray(reviewsData)) {
                return res.status(400).json({
                    success: false,
                    message: "Reviews must be an array.",
                });
            }

            currentData.reviews = reviewsData;
        }

        await distributor.save();

        return res.status(200).json({
            success: true,
            message: "Distributor language updated successfully.",
            data: distributor,
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};


export const deleteDistributorLanguage = async (req, res) => {
    try {
        const { id } = req.params;

        const distributor = await Distributor.findByIdAndDelete(id);

        if (!distributor) {
            return res.status(404).json({
                success: false,
                message: "Distributor data not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Distributor language deleted successfully.",
            data: distributor,
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};


