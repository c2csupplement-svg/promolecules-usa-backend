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
    english: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    arabic: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    farsi: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    malay: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    postuguese: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    french: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    russian: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    spainsh: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    },
    uzbek: {
        title: String,
        description: String,
        image: {
            type: String,
            default: null
        },
        content: String,
        author: String
    }
},
    { timestamps: true });

const blog = new model("blog", blogSchema);

export default blog;