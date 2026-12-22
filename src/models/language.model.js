import {Schema, model} from "mongoose";

const languageSchema = new Schema({
    language: String
});

const language = new model("language", languageSchema);

export default language;