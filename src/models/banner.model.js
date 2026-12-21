import { Schema, model } from "mongoose";

const {ObjectId} = Schema;

const bannerSchema = new Schema({
    desktop: String,
    mobile: String,
    link: String,
    language:String,
    languageId:{
        type:ObjectId,
        ref:"language"
    },
    heading: String,
    title: String,
    status: {
        type: Boolean,
        enum: [true, false],
        default: true
    }
}, { timestamps: true });

bannerSchema.index({languageId: 1})

const banner = new model("banner", bannerSchema);

export default banner;