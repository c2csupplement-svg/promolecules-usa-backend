import ProductCategory from "../models/productCategory.model.js"

export const addProductCategory = async (req, res) => {
    try {
        const { slug, english, arabic, farsi, french, malay, postuguese, russian, spainsh, uzbek, seo } = req.body;

        if (!slug?.trim()) {
            return res.status(400).json({ success: false, message: "Slug are required." });
        }

        const duplicateSlug = await ProductCategory.findOne({ slug: slug });

        if (duplicateSlug) {
            return res.status(400).json({ success: false, message: "Duplicate product category slug." })
        }

        if (!english?.trim() || !arabic?.trim() || !farsi?.trim() || !malay?.trim() || !french?.trim()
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

        await ProductCategory.create({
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

export const updateProductCategory = async (req, res) => {
    try {
        const { categoryId, slug, english, arabic, farsi, french, malay, postuguese, russian, spainsh, uzbek, seo } = req.body;

        if (!categoryId?.trim()) {
            return res.status(400).json({ success: false, message: "Category Id is required." });
        }

        const category = await ProductCategory.findById(categoryId);

        if (!category) {
            return res.status(404).json({ success: false, message: "Product Category not found." });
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

        return res.status(200).json({success:true, message:"Product Category successfully."})
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
} 

