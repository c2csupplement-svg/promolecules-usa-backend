import { Schema, model } from "mongoose";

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
                image: String
            }
        ]
    },
    reviews: [{
        name: String,
        rating: number,
        review: String,
        country: String
    }]
}, { timestamps: true });

homeSchema.index({languageId: 1})

const Home = new model("home", homeSchema);

export default Home;