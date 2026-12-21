import { Schema, model } from "mongoose";

const { ObjectId } = Schema

const faqSchema = new Schema({
    languge: String,
    languageId: {
        type: ObjectId,
        ref: "language"
    },
    questions: String,
    answer: String,
    status:{
        type:Boolean,
        enum:[true, false],
        default: true
    }
});

faqSchema.index({languageId: 1, status:1})

const faq = new model("faq", faqSchema);

export default faq;