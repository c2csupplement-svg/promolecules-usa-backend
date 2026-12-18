import {Schema, model} from "mongoose";

const contactSchema = new Schema({
    name:String,
    contact:Number,
    email:String,
    message:String
},{timestamps:true});

const contact = new model("distributorContact", contactSchema);

export default contact;    