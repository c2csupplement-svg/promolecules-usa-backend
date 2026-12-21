import {Schema, model} from "mongoose";

const {ObjectId} = Schema;

const logSchema = new Schema({
    name: String,
    userId:{
        type: ObjectId,
        ref:"auth"
    },
    activity: [{
        data:String,
        time: String,
        action: String
    }]
}, {timestamps: true});

logSchema.index({userId:1});

const log = new model("ActionLog", logSchema);

export default log
