
import Distributor from "../models/distributor.model.js";
import { supabase } from "../config/supabase.config.js";
import { uploadToCloudinary } from "../utils/cloudinary.js";
import Log from "../models/log.model.js";


const parseJSON = (value, fallback = []) => {
    if (value === undefined || value === null || value === "") {
        return fallback;
    }

    if (typeof value !== "string") {
        return value;
    }

    try {
        return JSON.parse(value.trim());
    } catch (error) {
        throw new Error(`Invalid JSON: ${error.message}`);
    }
};



const uploadBrochure = async (file, folder) => {
    if (!file) return null;

    if (!Buffer.isBuffer(file.buffer)) {
        throw new Error("Invalid brochure buffer.");
    }

    const fileName = `${folder}/${Date.now()}-${file.originalname}`;

    const { data, error } = await supabase.storage
        .from("distributor")
        .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            upsert: false,
        });

    if (error) {
        throw new Error(`Supabase upload failed: ${error.message}`);
    }


    const { data: publicData } = supabase.storage
        .from("distributor")
        .getPublicUrl(data.path);

    return publicData.publicUrl;
};


export const addDistributorLanguage = async (req, res) => {
    try {
        const { video, language, languageId, faq, reviews } = req.body;
        const { name, email, _id } = req?.user;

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

        let videos = [];
        let faqData = [];
        let reviewsData = [];


        if (video !== undefined) {
            videos = parseJSON(video, []);
        }

        if (faq !== undefined) {
            faqData = parseJSON(faq, []);
        }

        if (reviews !== undefined) {
            reviewsData = parseJSON(reviews, []);
        }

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

        const brochureUrl = await uploadBrochure(brochure, `${language}/brochure`);
        const bannerUrl = await uploadToCloudinary(banner.buffer, "distributor/banners");

        console.log(brochureUrl)

        const distributor = await Distributor.create({
                language: language.trim().toLowerCase(),
                languageId: languageId,
                brochure: brochureUrl,
                banner: bannerUrl.secure_url,
                faq: faqData,
                reviews: reviewsData,
                video: videos,
        });

        await Log.create({
            name: name,
            email: email,
            userId: _id,
            action: "Add new distributor data"
        })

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
        const {language, languagId, video, faq, reviews } = req.body;

        const { name, email, _id } = req?.user;
        const distributor = await Distributor.findById(id);

        if (!distributor) {
            return res.status(404).json({
                success: false,
                message: "Distributor data not found.",
            });
        }

        const currentData = distributor;

        if (language?.trim() && language !== undefined) {
            currentData.language = language.trim().toLowerCase();
        }
        if (languagId?.trim()) {
            currentData.languagId = languagId?.trim();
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
                    banner.buffer,
                    "distributor/banners"
                )
                : Promise.resolve(null),
        ]);

        if (brochureUrl) {
            currentData.brochure = brochureUrl;
        }

        if (bannerUrl) {
            currentData.banner = bannerUrl.secure_url;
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

        await Log.create({
            name: name,
            email: email,
            userId: _id,
            action: `Update distributor Data: ${id}`
        })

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
        const { name, email, _id } = req?.user;

        const distributor = await Distributor.findByIdAndDelete(id);

        if (!distributor) {
            return res.status(404).json({
                success: false,
                message: "Distributor data not found.",
            });
        }

        await Log.create({
            name: name,
            email: email,
            userId: _id,
            action: `Delete distributor Data: ${distributor.language}`
        })

        return res.status(200).json({
            success: true,
            message: "Distributor language deleted successfully.",
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};


