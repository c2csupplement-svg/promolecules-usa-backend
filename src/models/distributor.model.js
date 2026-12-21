import { Schema, model } from "mongoose";

const { ObjectId } = Schema

const distributorSchema = new Schema({
    language: String,
    languageId:{
        type: ObjectId,
        ref:"language"
    },
    brochure: String,
    banner: String,
    faq: [{ questions: String, answer: String }],
    reviews: [{
        name: String,
        rating: Number,
        review: String,
        country: String
    }],
    video: [String]
}, { timestamps: true });

distributorSchema.index({languageId: 1});

const distributor = new model("distributor", distributorSchema);

export default distributor;