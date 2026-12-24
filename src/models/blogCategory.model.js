import {Schema,model} from "mongoose";

const { ObjectId } = Schema

const blogCategorySchema = new Schema({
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

const blogCategory = new model("blogcategory", blogCategorySchema);

export default blogCategory;