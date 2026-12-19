import {Schema,model} from "mongoose";

const productCategorySchema = new Schema({
    slug:String,
    english:String,
    arabic:String,
    farsi:String,
    french:String,
    malay:String,
    postuguese:String,
    russian:String,
    spainsh:String,
    uzbek:String,
    seo:{String}
},{timestamps: true});

const productCategory = new model("productcategory", productCategorySchema);

export default productCategory;