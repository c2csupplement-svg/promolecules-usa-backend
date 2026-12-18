import {Schema, model} from "mongoose";

const distributorContactSchema = new Schema({
    name:String,
    contact:Number,
    country:String,
    businessName:String,
    email:String,
    product:[String],
    message:String
},{timestamps:true});

const distributorContact = new model("distributorContact", distributorContactSchema);

export default distributorContact;