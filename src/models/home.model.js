import { Schema, model } from "mongoose";

const {ObjectId} = Schema;

const homeSchema = new Schema({
    language: String,
    languageId: {
        type: ObjectId,
        ref: "language"
    },
    trendingcategory: {
        description: String,
        category: [
            {
                name: String,
                description: String,
                image: String,
                link: String,
                status: {
                    type: Boolean,
                    enum: [false, true],
                    default: true
                }
            }
        ]
    },
    reviews: [{
        name: String,
        rating: Number,
        review: String,
        country: String
    }],
    status: {
        type: Boolean,
        enum: [false, true],
        default: true
    }
}, { timestamps: true });

homeSchema.index({ languageId: 1 })

const Home = new model("home", homeSchema);

export default Home;