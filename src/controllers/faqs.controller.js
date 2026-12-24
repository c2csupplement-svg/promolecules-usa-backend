import Faqs from "../models/faqs.model.js";
import Log from "../models/log.model.js"

export const addFaqs = async (req, res) => {
    try {
        const { language, languageId, question, answer, status } = req.body;

        const {name, email, _id} = req?.user;

        if (!language?.trim() || !languageId?.trim() || !question?.trim() || !answer?.trim()) {
            return res.status(400).json({ success: false, message: "Send all required field value." });
        }

        const faq = await Faqs.create({
            language:language?.trim(),
            languageId: languageId?.trim(),
            question: question?.trim(),
            answer: answer?.trim(),
            status: status ?? true
        })

        await Log.create({
                    name:name,
                    email: email,
                    userId: _id,
                    action: "Add Faq"
                })

        return res.status(200).json({ success: true, message: "Faq add successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateFaqs = async (req, res) => {
    try {
        const { language, languageId, question, answer, status } = req.body;
        const {name, email, _id} = req?.user;

        const {faqId} = req.params;

        if (!faqId?.trim()) {
            return res.status(400).json({ success: false, message: "Faq Id is required." });
        }

        const faq = await Faqs.findById(faqId);

        if (!faq) {
            return res.status(404).json({ success: false, message: "Faq not found." });
        }

        if (language) {
            faq.language = language;
        }
        if (languageId) {
            faq.languageId = languageId;
        }
        if (question) {
            faq.question = question;
        }
        if (answer) {
            faq.answer = answer;
        }
        if(faq.status !== status){
            faq.status = status
        }

        await faq.save();

        await Log.create({
                    name:name,
                    email: email,
                    userId: _id,
                    action: `Update faq: ${faqId}`
                })

        return res.status(200).json({ success: true, message: "Faq update successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const deleteFaqs = async (req, res) => {
    try {
        const { faqId } = req.params;
        const {name, email, _id} = req?.user;

        if (!faqId) {
            return res.status(400).json({ success: false, message: "Faq Id is required." });
        }

        const faq = await Faqs.findByIdAndDelete(faqId);

        if (!faq) {
            return res.status(404).json({ success: false, message: "Faq is not found." });
        }

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: "Delete faq"
        })

        return res.status(200).json({ success: true, message: "Faq delete successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const getFaq = async (req, res) => {
    try{

        const {language} = req.body;



        const faq = await Faqs.find({language: language,status: true});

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

        const {language} = req.body;

        let filter = {};

        if(language?.trim()){
            filter.language = language
        }

        const faq = await Faqs.find(filter);

        if(faq.length === 0){
            return res.status(404).json({success:false, message:"faq is found."});
        }

        return res.status(200).json({success:false, faq: faq})
    }
    catch(err){
        return res.status(500).json({success:false, message:err.message})
    }
}

export const updateFaqStatus = async (req, res) => {
    try{
        const {faqId} = req.params;
        const {name, email, _id} = req?.user;

        if(!faqId?.trim()){
            return res.status(400).json({success:false, message: "Faq Id is required"});
        }

        const faq = await Faqs.findById(faqId);

        if(!faq){
            return res.status(404).json({success:false, message: "Faq not found."})
        }

        faq.status = !faq.status;

        await faq.save();

        await Log.create({
            name:name,
            email: email,
            userId: _id,
            action: `Update status of faq: ${faqId}`
        })

        return res.status(200).json({success: true, message: "Faq status update successfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}