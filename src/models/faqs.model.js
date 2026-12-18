import {Schema, model} from "mongoose";

const faqSchema = new Schema({
    english:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    arabic:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    farsi:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    french:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    malay:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    postugues:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    russian:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    spainsh:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    },
    uzbek:{
        faq:[{questions:String, answer:String}],
        comp:[{critialfactor:String, graymarketbrands:String, promolecules: String}]
    }
});

const faq = new model("faq", faqSchema);

export default faqSchema;