import Faqs from "../models/faqs.model.js";

export const addFaqs = async (req, res) => {
    try {
        const { english, arabic, farsi, french, malay, postugues, russian, spainsh, uzbek } = req.body;

        if (!english || !arabic || !farsi || !french || !malay || !postugues || !russian || !spainsh || !uzbek) {
            return res.status(400).json({ success: false, message: "All language is required." });
        }

        const faq = await Faqs.create({
            english: english,
            arabic: arabic,
            farsi: farsi,
            french: french,
            malay: malay,
            postugues: postugues,
            russian: russian,
            spainsh: spainsh,
            uzbek: uzbek
        })

        return res.status(200).json({ success: false, message: "Faq add successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateFaqs = async (req, res) => {
    try {
        const { faqId, english, arabic, farsi, french, malay, postugues, russian, spainsh, uzbek, status } = req.body;

        if (!faqId?.trim()) {
            return res.status(400).json({ success: false, message: "Faq Id is required." });
        }

        const faq = await Faqs.findById(faqId);

        if (!faq) {
            return res.status(404).json({ success: false, message: "Faq not found." });
        }

        if (english) {
            faq.english = english;
        }
        if (arabic) {
            faq.arabic = arabic;
        }
        if (farsi) {
            faq.farsi = farsi;
        }
        if (french) {
            faq.french = french;
        }
        if (malay) {
            faq.malay = malay;
        }
        if (postugues) {
            faq.postugues = postugues;
        }
        if (russian) {
            faq.russian = russian;
        }
        if (spainsh) {
            faq.spainsh = spainsh;
        }
        if (uzbek) {
            faq.uzbek = uzbek;
        }
        if(faq.status !== status){
            faq.status = status
        }

        await faq.save();

        return res.status(200).json({ success: false, message: "Faq update successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const deleteFaqs = async (req, res) => {
    try {
        const { faqId } = req.body;

        if (!faqId) {
            return res.status(400).json({ success: false, message: "Faq Id is required." });
        }

        const faq = await Faqs.findByIdAndDelete(faqId);

        if (!faq) {
            return res.status(404).json({ success: false, message: "Faq is not found." });
        }

        return res.status(200).json({ success: false, message: "Faq delete successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const getFaq = async (req, res) => {
    try{
        const faq = await faq.find({status: true});

        if(faq.length === 0){
            return res.status(404).json({success:false, message:"faq is found."});
        }

        return res.status(200).json({success:false, faq: faq})
    }
    catch(err){
        return res.status(500).json({success:false, message:err.message})
    }
}

export const getFaqAdmin = async (req, res) => {
    try{
        const faq = await faq.find();

        if(faq.length === 0){
            return res.status(404).json({success:false, message:"faq is found."});
        }

        return res.status(200).json({success:false, faq: faq})
    }
    catch(err){
        return res.status(500).json({success:false, message:err.message})
    }
}