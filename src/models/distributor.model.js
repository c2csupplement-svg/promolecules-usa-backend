import {Schema, model} from "mongoose";

const distributorSchema = new Schema({
    video:[String],
    english:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    arabic:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    farsi:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    french:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    malay:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    postuguese:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    russian:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    spainsh:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    },
    uzbek:{
        brochure:String, 
        banner:String,
        faq:[{questions:String, answer:String}],
        reviews: [{
            name: String,
            rating: number,
            review: String,
            country: String
        }]
    }
},{timestamps: true});

const distributor = new model("distributor", distributorSchema);

export default distributor;