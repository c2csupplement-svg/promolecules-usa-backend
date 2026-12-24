import { Schema, model } from "mongoose";

const { ObjectId } = Schema;

const logSchema = new Schema({
    name: String,
    email:String,
    userId: {
        type: ObjectId,
        ref: "auth"
    },
    action: String
}, { timestamps: true });

logSchema.index({ userId: 1 });

const log = new model("ActionLog", logSchema);

export default log
