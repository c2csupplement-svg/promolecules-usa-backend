import { Schema, model } from "mongoose";

const { ObjectId } = Schema

const blogSchema = new Schema({
    categoryId: {
        type: ObjectId,
        ref: "blogcategory"
    },
    slug: {
        type: String,
        required: true,
        unique: true
    },
    language:String,
    languageId:{
        type:ObjectId,
        ref:"language"
    },
    title: String,
    description: String,
    image: {
        type: String,
        default: null
    },
    content: String,
    author: String,
    seo: {
        metaTitle: {
            type: String,
            trim: true,
            maxlength: 60,
        },

        metaDescription: {
            type: String,
            trim: true,
            maxlength: 160,
        },

        keywords: [
            {
                type: String,
                trim: true,
                lowercase: true,
            },
        ],

        canonicalUrl: {
            type: String,
            default: null,
            trim: true,
        },

        ogTitle: {
            type: String,
            default: null,
            trim: true,
        },

        ogDescription: {
            type: String,
            default: null,
            trim: true,
        },

        ogImage: {
            type: String,
            default: null,
            trim: true,
        },
        twitterTitle: {
            type: String,
            default: null,
            trim: true,
        },

        twitterDescription: {
            type: String,
            default: null,
            trim: true,
        },

        twitterImage: {
            type: String,
            default: null,
            trim: true,
        },
        facebookTitle: {
            type: String,
            default: null,
            trim: true,
        },

        facebookDescription: {
            type: String,
            default: null,
            trim: true,
        },

        facebookImage: {
            type: String,
            default: null,
            trim: true,
        },
    },
    status: {
        type: Boolean,
        default: true,
        enum: [true, false]
    },
},
    { timestamps: true });

blogSchema.index({languageId:1})

const blog = new model("blog", blogSchema);

export default blog;