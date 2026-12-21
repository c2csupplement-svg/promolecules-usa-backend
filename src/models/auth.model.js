import {Schema, model} from "mongoose";

const authSchema = new Schema({
    name: String,
    email: String, 
    password: String,
    status: {
        type: Boolean,
        enum:[true, false],
        default: true
    }
}, {timestamps: true});

const auth =  new model("auth", authSchema);

export default auth;