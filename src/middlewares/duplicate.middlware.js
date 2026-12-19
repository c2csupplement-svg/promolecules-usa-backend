import ProductCategory from "../models/productCategory.model.js";

export const duplicateProductCategory = async (req, res, next) => {
    try{
        const {slug} = req.body;    
        
        if(!slug?.trim()){
            return res.status(400).json({success:false, message: "Slug are required."})
        }

        const isDuplicate = await ProductCategory.findOne({slug:slug});

        if(isDuplicate){
            return res.status(400).json({success:false, message: "Duplicate Slug"})
        }

        next();
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}