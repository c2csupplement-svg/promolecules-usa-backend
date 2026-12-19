import {Schema, model} from "mongoose";

const bannerSchema = new Schema({
    desktop:String,
    mobile:String,
    link:String,
    english:{
        heading:String,
        title:String,
    },
    arabic:{
        heading:String,
        title:String,
    },
    farsi:{
        heading:String,
        title:String,
    },
    french:{
        heading:String,
        title:String,
    },
    postuguese:{
        heading:String,
        title:String,
    },
    malay:{
        heading:String,
        title:String,
    },
    russian:{
        heading:String,
        title:String,
    },
    spainsh:{
        heading:String,
        title:String,
    },
    uzbek:{
        heading:String,
        title:String,
    },
    status:{
        type: Boolean,
        enum:[true, false],
        default: true
    }
}, {timestamps: true});

const banner = new model("banner", bannerSchema);

export default banner;