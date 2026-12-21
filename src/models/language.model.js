import {Schema, model} from "mongoose";

const languageSchema = new Schema({
    language: String
});

const languge = new model("language", languageSchema);

export default languge;