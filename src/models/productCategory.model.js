import {Schema,model} from "mongoose";

const {ObjectId} = Schema

const productCategorySchema = new Schema({
    name:String,
    slug:String,
    language: String,
    languageId: {
        type: ObjectId,
        ref:"language"
    },
    status:{
        type:Boolean,
        enum:[true, false],
        default: true
    },
    relateCategoryId:[{
        type:ObjectId,
        ref:"productcategory"
    }],
    seo:{}
},{timestamps: true});

productCategorySchema.index({languageId: 1, language: 1})

const productCategory = new model("productcategory", productCategorySchema);

export default productCategory;