
import { Schema, model } from "mongoose";

const { ObjectId } = Schema;

const productSchema = new Schema({
    categoryId: {
        type: ObjectId,
        ref: "productcategory",
        index: true,
    },
    slug: {
        type: String,
        unique: true,
        index: true,
    },
    name: String,
    rating: Number,
    featuredImage: String,
    galleryImages: [String],
    language: {
        type: String,
        index: true,
    },
    languageId: {
        type: ObjectId,
        ref: "language",
        index: true,
    },
    title: String,
    variant: [{
        flavour: String,
        serving: Number,
        price: Number,
    }],
    description: String,
    keybenefits: [String],
    whychooseus: [String],
    howtouse: [String],
    safetyinformation: [String],
    whoshoulduse: [String],
    faqs: [{
        question: String,
        answer: String,
    }],
    status: {
        type: Boolean,
        enum: [true, false],
        default: true,
        index: true,
    },
    seo: {},
    reviews: [{
        name: String,
        rating: Number,
        review: String,
        country: String,
    }],
}, { timestamps: true });

productSchema.index({ categoryId: 1, status: 1 });
productSchema.index({ languageId: 1, status: 1 });
productSchema.index({ language: 1, status: 1 });

const Product = model("product", productSchema);

export default Product;
