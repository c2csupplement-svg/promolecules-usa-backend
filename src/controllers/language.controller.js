import Language from "../models/language.model.js";
import Log from "../models/log.model.js"

export const addLanguage = async (req, res) => {
    try {
        const { language } = req.body;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!language) {
            return res.status(400).json({ success: false, message: "Language name is required." });
        }

        const newLanguage = await Language.create({
            language: language
        });

        if (!newLanguage) {
            return res.status(500).json({ success: false, message: "Something went wrong." });
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Add Language"
        })

        return res.status(200).json({ success: true, message: "Language add successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateLanguage = async (req, res) => {
    try {
        const { language, languageId } = req.body;

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!languageId) {
            return res.status(400).json({ succes: false, messsage: "Language Id is required." });
        }

        const languageData = await Language.findByIdAndUpdate(languageId, { language: language });

        if (!languageData) {
            return res.status(404).json({success:false, message: "Language not found."});
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Language update"
        })

        return res.status(200).json({success:true, message: "Language update successfully."});
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const getLanguage = async (req, res) => {
    try{
        const language = await Language.find();

        if(language.length === 0){
            return res.status(404).json({success:false, message:"Language not found."});
        }

        return res.status(200).json({success:true, language: language});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}

export const deleteLanguage = async (req, res) => {
    try{
        const {languageId} = req.body;

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if(!languageId){
            return res.status(400).json({success:false, message: "Language not found."});
        }

        const language = await Language.findByIdAndDelete(languageId);

        if(!language){
            return res.status(404).json({success:false, message:"Language not found."})
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Language Delete"
        })
        return res.status(200).json({success:true, message:"Language delete successfully."})
    }
    catch(err){
        return res.status(500).json({success: false, message: err.message})
    }
}