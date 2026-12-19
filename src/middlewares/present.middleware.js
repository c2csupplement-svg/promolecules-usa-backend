import ProductCategory from "../models/productCategory.model.js";

export const productCategoryPresent = async (req, res, next) => {
    try{
        const {categoryId} = req.body;

        if(!categoryId?.trim()){
            return res.status(400).json({success:false, message: "Category Id are required."})
        }

        const isPresent = await ProductCategory.findById(categoryId);

        if(!isPresent){
            return res.status(404).json({success:false, message: "Category not found"});
        }

        next();
    }
    catch(err){
        return res.status(500),json({success:false, message: err.message})
    }
}