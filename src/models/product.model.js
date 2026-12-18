import { Schema, model } from "mongoose";

const { ObjectId } = Schema

const productSchema = new Schema({
    categoryId: {
        type: ObjectId,
        ref:"productcategory"
    },
    slug: {
        type: String,
        unique: true
    },
    name: String,
    rating: Number,
    featuredImage: String,
    galleryImages: [String],
    status: {
        type:Boolean,
        enum: [true, false],
        default: true
    },
    seo: {},
    english: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    arabic: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    farsi: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    french: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    malay: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    postuguese: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    russian: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    spanish: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    ubzek: {
        title: String,
        variant: [{ flavour: String, serving: number, price: number }],
        description: String,
        keybenefits: [String],
        whychooseus: [String],
        howtouse: [String],
        safetyinformation: [String],
        whoshouluse: [String],
        faqs: [{ question: String, answer: String }],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    }
}, { timestamps: true });

const product = new model("product", productSchema);

export default product;