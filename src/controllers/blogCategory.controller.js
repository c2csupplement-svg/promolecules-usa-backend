import BlogCategory from "../models/blogCategory.model.js";
import Blog from "../models/blog.model.js"

export const addBlogCategory = async (req, res) => {
    try {
        const {name, slug, english, arabic, farsi, french, malay, postuguese, russian, spainsh, uzbek, seo } = req.body;

        if (!slug?.trim()) {
            return res.status(400).json({ success: false, message: "Slug are required." });
        }

        const duplicateSlug = await BlogCategory.findOne({ slug: slug });

        if (duplicateSlug) {
            return res.status(400).json({ success: false, message: "Duplicate Blog category slug." })
        }

        if (!name?.trim() || !english?.trim() || !arabic?.trim() || !farsi?.trim() || !malay?.trim() || !french?.trim()
            || !postuguese?.trim() || !russian?.trim() || !spainsh?.trim() || !uzbek?.trim()) {
            return res.status(400).json({ success: false, message: "Category name want in all 9 language." });
        }

        let parsedSeo = {};

        if (seo?.trim()) {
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
            english: english?.trim(),
            arabic: arabic?.trim(),
            farsi: farsi?.trim(),
            malay: malay?.trim(),
            french: french?.trim(),
            postuguese: postuguese?.trim(),
            russian: russian?.trim(),
            spainsh: spainsh?.trim(),
            uzbek: uzbek?.trim(),
            seo: parsedSeo
        });


        return res.status(200).json({ success: true, message: "Category add successfully" });

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateBlogCategory = async (req, res) => {
    try {
        const {name, categoryId, slug, english, arabic, farsi, french, malay, postuguese, russian, spainsh, uzbek, seo } = req.body;

        if (!categoryId?.trim()) {
            return res.status(400).json({ success: false, message: "Category Id is required." });
        }

        const category = await BlogCategory.findById(categoryId);

        if (!category) {
            return res.status(404).json({ success: false, message: "Blog Category not found." });
        }

        if (name?.trim()) {
            category.name = name?.trim();
        }
        if (slug?.trim()) {
            category.slug = slug?.trim();
        }
        if (english?.trim()) {
            category.english = english?.trim()
        }
        if (arabic?.trim()) {
            category.arabic = arabic?.trim()
        }
        if (farsi?.trim()) {
            category.farsi = farsi?.trim()
        }
        if (french?.trim()) {
            category.french = french?.trim()
        }
        if (malay?.trim()) {
            category.malay = malay?.trim()
        }
        if (postuguese?.trim()) {
            category.postuguese = postuguese?.trim()
        }
        if (russian?.trim()) {
            category.russian = russian?.trim()
        }
        if (spainsh?.trim()) {
            category.spainsh = spainsh?.trim()
        }
        if (uzbek?.trim()) {
            category.uzbek = uzbek?.trim()
        }
        if (seo) {
            category.seo = typeof seo === "string"
                ? JSON.parse(seo)
                : seo;
        }

        await category.save();

        return res.status(200).json({success:true, message:"Blog Category successfully."})
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
} 

export const deleteBlogCategory = async (req, res) => {
    try{
        const {categoryId} = req.body;

        const isBlogAssign = await Blog.findOne({categoryId:categoryId});

        if(!isBlogAssign?.trim()){
            return res.status(401).json({success:false, message: "Can't delete this category because it's assign some Blog."});
        }

        await BlogCategory.findByIdAndDelete(categoryId);

        return res.status(200).json({success:true, message: "Category delete successfully."});
    }
    catch(err){
        return res.status()
    }
}

export const getBlogCategory = async (req, res) => {
    try {
        const { language } = req.body;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        const allowedLanguages = [
            "english",
            "arabic",
            "farsi",
            "french",
            "malay",
            "postuguese",
            "russian",
            "spainsh",
            "uzbek"
        ];

        const selectedLanguage = language.toLowerCase().trim();

        if (!allowedLanguages.includes(selectedLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language."
            });
        }

        const category = await BlogCategory.find()
            .select(`_id name slug ${selectedLanguage} seo`)
            .lean();

        return res.status(200).json({
            success: true,
            category
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};


