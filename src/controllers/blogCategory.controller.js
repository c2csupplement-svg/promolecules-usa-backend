import BlogCategory from "../models/blogCategory.model.js";
import Blog from "../models/blog.model.js";
import Log from "../models/log.model.js"

export const addBlogCategory = async (req, res) => {
    try {
        const { name, slug, language, languageId, status, relateCategoryId, seo } = req.body;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!slug?.trim()) {
            return res.status(400).json({ success: false, message: "Slug are required." });
        }

        const duplicateSlug = await BlogCategory.findOne({ slug: slug });

        if (duplicateSlug) {
            return res.status(400).json({ success: false, message: "Duplicate Blog category slug." })
        }

        if (!name?.trim() || !language?.trim() || !languageId?.trim()) {
            return res.status(400).json({ success: false, message: "I want all important value." });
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

        await BlogCategory.create({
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
            action: "Add Blog Category"
        })


        return res.status(200).json({ success: true, message: "Category add successfully" });

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateBlogCategory = async (req, res) => {
    try {
        const { name, categoryId, slug, language, languageId, status, relateCategoryId, seo } = req.body;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if (!categoryId?.trim()) {
            return res.status(400).json({ success: false, message: "Category Id is required." });
        }

        const category = await BlogCategory.findById(categoryId);

        if (!category) {
            return res.status(404).json({ success: false, message: "Blog Category not found." });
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
            userId: userId,
            email: email,
            action: `Update Blog Category: ${categoryId}`
        })

        return res.status(200).json({ success: true, message: "Blog Category successfully." })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const deleteBlogCategory = async (req, res) => {
    try {
        const { categoryId } = req.body;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        const isBlogAssign = await Blog.findOne({ categoryId: categoryId });

        if (isBlogAssign?.trim()) {
            return res.status(401).json({ success: false, message: "Can't delete this category because it's assign some Blog." });
        }

        await BlogCategory.findByIdAndDelete(categoryId);

        if (!BlogCategory) {
            return res.status(404).json({
                success: false,
                message: "Product Category not found."
            });
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: `Delete Blog Category: ${categoryId}`
        })

        return res.status(200).json({ success: true, message: "Category delete successfully." });
    }
    catch (err) {
        return res.status()
    }
}

export const getBlogCategory = async (req, res) => {
    try{
        const {language} = req.body;

        const category = await BlogCategory.find({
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
};

export const getBlogCategoryByAdmin = async (req, res) => {
    try{
        const category = await BlogCategory.find();

        if(category.length === 0){
            return res.status(404).json({success:false, message: "Category not found."});
        }

        return res.status(200).json({success:true, category: category});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}

export const updateBlogCategoryStatus = async (req,res) => {
    try{
        const {categoryId} = req.body;

         const userName = req.user?.name;
        const userId = req.user?._id;
        const email = req.user?.email;

        if(!categoryId){
            return res.status(400).json({success:false, message:"Category id is required."});
        }

        const category = await BlogCategory.findById(categoryId);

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


