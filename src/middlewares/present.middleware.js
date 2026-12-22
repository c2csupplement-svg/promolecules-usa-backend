import Auth from "../models/auth.model.js";

export const userPresent = async (req, res, next) => {
    try{
        const {email} = req.body;

        if(!email.trim()){
            return res.status(400).json({success:false, message: "Email is required."});
        }

        const isPresent = await Auth.findOne({email: email});

        if(!isPresent){
            return res.status(404).json({success: false, message: "wrong email address"});
        }

        req.user = isPresent;

        return next()
    }
    catch(err){
        return req.status(500).json({success:false, message: err.message});
    }
}