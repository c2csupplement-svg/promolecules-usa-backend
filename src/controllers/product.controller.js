import Product from "../models/product.model.js";
import ProductCategory from "../models/productCategory.model.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js"

const languageFields = [
    "english",
    "arabic",
    "farsi",
    "french",
    "malay",
    "postuguese",
    "russian",
    "spainsh",
    "ubzek"
];

const parseJSON = (value) => {
    if (typeof value !== "string") return value;
    return JSON.parse(value);
};

export const addProduct = async (req, res) => {
    try {
        const { categoryId, slug, name, rating, status, seo,
            english, arabic, farsi, french, malay, postuguese, russian, spainsh, ubzek } = req.body;

        if (!categoryId || !slug?.trim() || !name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category, slug and name are required."
            });
        }

        if (
            rating === undefined ||
            rating === null ||
            Number.isNaN(Number(rating)) ||
            Number(rating) < 0 ||
            Number(rating) > 5
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be a number between 0 and 5."
            });
        }

        const categoryExists = await ProductCategory.findById(categoryId);

        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Product category not found."
            });
        }

        const languages = {
            english: parseJSON(english),
            arabic: parseJSON(arabic),
            farsi: parseJSON(farsi),
            french: parseJSON(french),
            malay: parseJSON(malay),
            postuguese: parseJSON(postuguese),
            russian: parseJSON(russian),
            spainsh: parseJSON(spainsh),
            ubzek: parseJSON(ubzek)
        };

        for (const [language, data] of Object.entries(languages)) {
            if (!data || typeof data !== "object" || Array.isArray(data)) {
                return res.status(400).json({
                    success: false,
                    message: `${language} content is required and must be an object.`
                });
            }

            if (!data.title?.trim() || !data.description?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: `${language} title and description are required.`
                });
            }

            if (!Array.isArray(data.variant) || data.variant.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: `${language} must have at least one variant.`
                });
            }
        }

        const featuredImage = req.files?.featureImage[0];
        const galleryImages = req.files?.images[0]

        const existingProduct = await Product.findOne({ slug });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "Product with this slug already exists."
            });
        }

        const featureImageResult = await uploadToCloudinary(
            featuredImage.buffer,
            name
        ).secure_url;

        const imageResult = [];

        if (galleryImages.length > 0) {
            const uploadedImages = await Promise.all(
                galleryImages.map(async (image) => {
                    const result = await uploadToCloudinary(
                        image.buffer,
                        name
                    );

                    return result.secure_url;
                })
            );

            imageResult.push(...uploadedImages);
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

        const product = await Product.create({
            categoryId,
            slug: slug.trim(),
            name: name.trim(),
            rating: Number(rating),
            featuredImage: featureImageResult,
            galleryImages: imageResult,
            status: status ?? true,
            seo: parsedSeo || {},
            ...languages
        });

        return res.status(201).json({
            success: true,
            message: "Product added successfully.",
            product
        });

    } catch (err) {
        console.error("Add Product Error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists."
            });
        }

        if (err.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: err.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: err.message
        });
    }
};

export const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const {
            categoryId,
            slug,
            name,
            rating,
            status,
            seo
        } = req.body;

        const updateData = {};

        if (categoryId !== undefined) {


            const categoryExists = await ProductCategory.findById(categoryId);

            if (!categoryExists) {
                return res.status(404).json({
                    success: false,
                    message: "Product category not found."
                });
            }

            updateData.categoryId = categoryId;
        }

        if (slug !== undefined) {
            if (!slug.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Slug is required."
                });
            }

            const existingProduct = await Product.findOne({
                slug: slug.trim(),
                _id: { $ne: productId }
            });

            if (existingProduct) {
                return res.status(409).json({
                    success: false,
                    message: "Product slug already exists."
                });
            }

            updateData.slug = slug.trim();
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product name is required."
                });
            }

            updateData.name = name.trim();
        }

        if (rating !== undefined) {
            if (
                rating === "" ||
                !Number.isFinite(Number(rating)) ||
                Number(rating) < 0 ||
                Number(rating) > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Rating must be a number between 0 and 5."
                });
            }

            updateData.rating = Number(rating);
        }

        if (status !== undefined) {
            updateData.status = status === true || status === "true";
        }

        if (seo !== undefined) {
            updateData.seo = parseJSON(seo);
        }

        for (const language of languageFields) {
            if (req.body[language] !== undefined) {
                const data = parseJSON(req.body[language]);

                if (!data || typeof data !== "object" || Array.isArray(data)) {
                    return res.status(400).json({
                        success: false,
                        message: `${language} must be an object.`
                    });
                }

                if (!data.title?.trim() || !data.description?.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: `${language} title and description are required.`
                    });
                }

                if (!Array.isArray(data.variant) || data.variant.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: `${language} must have at least one variant.`
                    });
                }

                updateData[language] = data;
            }
        }

        const featuredImage = req.files?.featureImage?.[0];

        if (featuredImage) {
            const result = await uploadToCloudinary(
                featuredImage.buffer,
                name || product.name
            );

            updateData.featuredImage = result.secure_url;
        }

        const galleryImages = req.files?.images || [];

        if (galleryImages.length > 0) {
            const uploadedImages = await Promise.all(
                galleryImages.map(async (image) => {
                    const result = await uploadToCloudinary(
                        image.buffer,
                        name || product.name
                    );

                    return result.secure_url;
                })
            );

            updateData.galleryImages = [
                ...product.galleryImages,
                ...uploadedImages
            ];
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            productId,
            { $set: updateData },
            { new: true, runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product: updatedProduct
        });

    } catch (err) {
        console.error("Update Product Error:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product slug already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        const product = await Product.findByIdAndDelete(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully."
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getProductBySlug = async (req, res) => {
    try {
        const { slug, language } = req.params;

        if (!slug?.trim() || !language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language and slug both are required."
            });
        }

        const selectedLanguage = language.toLowerCase().trim();

        if (!languageFields.includes(selectedLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language."
            });
        }

        const product = await Product.findOne({
            slug: slug.trim()
        })
            .select(`
                _id
                categoryId
                slug
                name
                rating
                featuredImage
                galleryImages
                status
                seo
                ${selectedLanguage}
            `)
            .populate({
                path: "categoryId",
                select: "_id slug seo"
            })
            .lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        return res.status(200).json({
            success: true,
            product
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const getProducts = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = "",
            categoryId,
            status,
            language
        } = req.query;

        if (!language?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Language is required."
            });
        }

        const selectedLanguage = language.toLowerCase().trim();

        if (!languageFields.includes(selectedLanguage)) {
            return res.status(400).json({
                success: false,
                message: "Invalid language."
            });
        }

        const currentPage = Math.max(1, Number(page) || 1);
        const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

        const filter = {};

        if (typeof search === "string" && search.trim()) {
            filter.$or = [
                {
                    name: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    slug: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                },
                {
                    [`${selectedLanguage}.title`]: {
                        $regex: search.trim(),
                        $options: "i"
                    }
                }
            ];
        }

        if (categoryId) {
            if (!mongoose.Types.ObjectId.isValid(categoryId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID."
                });
            }

            filter.categoryId = categoryId;
        }

        if (status !== undefined) {
            filter.status = status === "true";
        }

        const [products, total] = await Promise.all([
            Product.find(filter)
                .select(`
                    _id
                    categoryId
                    slug
                    name
                    rating
                    featuredImage
                    galleryImages
                    status
                    seo
                    ${selectedLanguage}
                `)
                .populate({
                    path: "categoryId",
                    select: "_id slug seo"
                })
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            Product.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: products.length,
            page: currentPage,
            limit: perPage,
            total,
            totalPages: Math.ceil(total / perPage),
            products
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

export const updateStatus = async (req, res) => {
    try{
        const {productId} = req.body;

        if(!productId?.trim()){
            return res.status(400).json({success:false, message: "Product Id is required."});
        }

        const product = await Product.findById({})
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message})
    }
}



