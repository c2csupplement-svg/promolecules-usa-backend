import Banner from "../models/banner.model.js";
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
    "ubzek"
];

const parseJSON = (value) => {
    if (typeof value !== "string") return value;
    return JSON.parse(value);
};

const validateLanguage = (language, data) => {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return `${language} content is required and must be an object.`;
    }

    if (!data.title?.trim() || !data.heading?.trim()) {
        return `${language} heading and title are required.`;
    }

    return null;
};

export const addBanner = async (req, res) => {
    try {
        const { link,status, english, arabic, farsi, french, postuguese, malay, russian, spainsh, uzbek, } = req.body;
        const desktopImage = req?.files?.desktop;
        const mobileImage = req?.files?.mobile;

        if(!desktopImage || !mobileImage){
            return res.status(400).json({success:false, message: "Desktop and mobile both image is required."});
        }

        const languages = {
            english: parseJSON(english),
            arabic: parseJSON(arabic),
            farsi: parseJSON(farsi),
            french: parseJSON(french),
            malay: parseJSON(malay),
            postuguese: parseJSON(postuguese),
            russian: parseJSON(russian),
            spainsh: parseJSON(spainsh),
            ubzek: parseJSON(uzbek)
        };

        for(const [language, data] of Object.entries(languages)){
            if(!data || typeof data !== "object" || Array.isArray(data)){
                return res.status(400).json({
                    success:false, 
                    message: `${language} content is required and must be an object.`
                });
            }

            if(!data?.title?.trim() || !data?.heading?.trim()){
                return res.status(400).json({
                    success:false, message: `${language} heading and title are required`
                });
            }
        }

        let desktopResult = await uploadToCloudinary(
            desktopImage.buffer,
        );

        let mobileResult = await uploadToCloudinary(
            mobileImage.buffer
        );

        await Banner.create({
            link:link?.trim() || null,
            desktop:desktopResult.secure_url,
            mobile:mobileResult.secure_url,
            status: status ?? true,
            ...languages
        });

        return res.status(200).json({success:true, message:"Banner add successfully."});

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateBanner = async (req, res) => {
    try {
        const { bannerId } = req.params;
        const { link, status } = req.body;

        const banner = await Banner.findById(bannerId);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        const updateData = {};

        if (link !== undefined) {
            updateData.link = link?.trim() || null;
        }

        if (status !== undefined) {
            updateData.status = status === true || status === "true";
        }

        for (const language of languageFields) {
            if (req.body[language] !== undefined ||
                (language === "ubzek" && req.body.uzbek !== undefined)) {

                const rawData = language === "ubzek"
                    ? req.body.uzbek ?? req.body.ubzek
                    : req.body[language];

                const data = parseJSON(rawData);

                const error = validateLanguage(language, data);

                if (error) {
                    return res.status(400).json({
                        success: false,
                        message: error
                    });
                }

                updateData[language] = data;
            }
        }

        const desktopImage = req.files?.desktop?.[0];
        const mobileImage = req.files?.mobile?.[0];

        if (desktopImage) {
            const result = await uploadToCloudinary(
                desktopImage.buffer,
                bannerId
            );

            updateData.desktop = result.secure_url;
        }

        if (mobileImage) {
            const result = await uploadToCloudinary(
                mobileImage.buffer,
                bannerId
            );

            updateData.mobile = result.secure_url;
        }

        const updatedBanner = await Banner.findByIdAndUpdate(
            bannerId,
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Banner updated successfully.",
            banner: updatedBanner
        });

    } catch (err) {
        console.error("Update Banner Error:", err);

        return res.status(
            err instanceof SyntaxError || err.name === "ValidationError"
                ? 400 : 500
        ).json({
            success: false,
            message: err.message
        });
    }
};

export const deleteBanner = async (req, res) => {
    try {
        const { bannerId } = req.params;

       

        const banner = await Banner.findByIdAndDelete(bannerId);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Banner deleted successfully."
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getBanner = async (req, res) => {
    try {
        const { bannerId } = req.params;

        const banner = await Banner.findById(bannerId).lean();

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found."
            });
        }

        return res.status(200).json({
            success: true,
            banner
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getBanners = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            status
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (typeof search === "string" && search.trim()) {
            filter.$or = [
                {
                    link: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    "english.title": {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    "english.heading": {
                        $regex: search.trim(),
                        $options: "i"
                    }
                }
            ];
        }

        if (status !== undefined) {
            filter.status = status === "true";
        }

        const [banners, total] = await Promise.all([
            Banner.find(filter)
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            Banner.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: banners.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            banners
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const updateBannerStatus = async (req, res) => {
    try{
        const { bannerId } = req.params;

        if(!bannerId?.trim()){
            return res.status(400).json({success:false, message: "Banner Id is required."});
        }

        const banner = await Banner.findById(bannerId);

        banner.status = !banner.status;

        return res.status(200).json({success:false, message: "Banner status update successfully."});
    }catch(err){
        return res.status(500).json({success:true, message: err.message});
    }
}
