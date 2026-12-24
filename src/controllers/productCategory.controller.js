import ProductCategory from "../models/productCategory.model.js";
import Product from "../models/product.model.js";
import Log from "../models/log.model.js";

export const addProductCategory = async (req, res) => {
    try {
        const { name, slug, language, languageId, relateCategoryId, seo, status } = req.body;

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!slug?.trim()) {
            return res.status(400).json({ success: false, message: "Slug are required." });
        }

        const duplicateSlug = await ProductCategory.findOne({ slug: slug });

        if (duplicateSlug) {
            return res.status(400).json({ success: false, message: "Duplicate product category slug." })
        }

        if (!name?.trim() || !language?.trim() || !languageId?.trim()) {
            return res.status(400).json({ success: false, message: "Name, language and language id is required." });
        }

        let parsedSeo = {};

        if (seo) {
            try {
                parsedSeo =
                    typeof seo === "string"
                        ? JSON.parse(seo)
                        : seo || {};
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Invalid SEO format"
                });
            }
        }

        await ProductCategory.create({
            name: name?.trim(),
            slug: slug?.trim(),
            language: language?.trim(),
            languageId: languageId,
            seo: parsedSeo,
            relateCategoryId: relateCategoryId,
             status: status ?? true
        });


        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Add Product Category"
        })


        return res.status(200).json({ success: true, message: "Category add successfully" });

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateProductCategory = async (req, res) => {
    try {
        const {
            name,
            categoryId,
            slug,
            language,
            languageId,
            status,
            relateCategoryId,
            seo
        } = req.body;

        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!categoryId?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category Id is required."
            });
        }

        const category = await ProductCategory.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Product Category not found."
            });
        }

        if (name !== undefined) {
            category.name = name?.trim();
        }

        if (slug !== undefined) {
            category.slug = slug?.trim();
        }

        if (language !== undefined) {
            category.language = language?.trim();
        }

        if (languageId !== undefined) {
            category.languageId = languageId;
        }

        if (status !== undefined) {
            if (typeof status !== "boolean" && !["true", "false"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Status must be a boolean value."
                });
            }

            category.status = status === true || status === "true";
        }

        if (relateCategoryId !== undefined) {
            const relatedIds = typeof relateCategoryId === "string"
                ? JSON.parse(relateCategoryId)
                : relateCategoryId;

            if (!Array.isArray(relatedIds)) {
                return res.status(400).json({
                    success: false,
                    message: "Related Category Id must be an array."
                });
            }

            category.relateCategoryId = relatedIds;
        }

        if (seo !== undefined) {
            category.seo = typeof seo === "string"
                ? JSON.parse(seo)
                : seo;
        }

        await category.save();

        await Log.create({
            name: userName,
            userId,
            email,
            action: `Update Product Category: ${categoryId}`
        });

        return res.status(200).json({
            success: true,
            message: "Product Category updated successfully.",
            category
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const deleteProductCategory = async (req, res) => {
    try {
        const { categoryId } = req.body;

           const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        const isProductAssign = await Product.findOne({ categoryId: categoryId });

        if (isProductAssign?.trim()) {
            return res.status(401).json({ success: false, message: "Can't delete this category because it's assign some product." });
        }

        const productCategory = await ProductCategory.findByIdAndDelete(categoryId);

        if (!productCategory) {
            return res.status(404).json({
                success: false,
                message: "Product Category not found."
            });
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: `Delete Product Category: ${categoryId}`
        })

        return res.status(200).json({ success: true, message: "Category delete successfully." });
    }
    catch (err) {
        return res.status()
    }
}

export const updateProductCategoryStatus = async (req,res) => {
    try{
        const {categoryId} = req.body;

         const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if(!categoryId){
            return res.status(400).json({success:false, message:"Category id is required."});
        }

        const category = await ProductCategory.findById(categoryId);

        if(!category){
            return res.status(404).json({success:false, message: "Product Category not found."})
        }

        category.status = !category.status;

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: `Status Update Product Category: ${categoryId}`
        })

        await category.save();

        return res.status(200).json({success:true, message:"Product Category Status Update Sucessfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}

export const getProductCategory = async (req, res) => {
    try{
        const {language} = req.body;

        if(!language){
            return res.status(400).json({success:false, message:"Language is required."});
        }

        const category = await ProductCategory.find({
            language:language,
            status: true
        });

        if(category.length === 0){
            return res.status(404).json({success:false, message: "Product category not found."});
        }

        return res.status(200).json({success:true, category: category});
    }
    catch(err){
        return res.status(500).json({success:false, message:err.message})
    }
}

export const getProductCategoryByAdmin = async (req, res) => {
    try{
        const category = await ProductCategory.find();

        if(category.length === 0){
            return res.status(404).json({success:false, message: "Category not found."});
        }

        return res.status(200).json({success:true, category: category});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}


