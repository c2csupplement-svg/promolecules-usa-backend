import { Schema, model } from "mongoose";

const homeSchema = new Schema({
    english: {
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
    },
    arabic: {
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
    },
    farsi: {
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
    },
    french: {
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
    },
    malay: {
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
    },
    postuguese: {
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
    },
    russian: {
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
    },
    spainsh: {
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
    },
    uzbek: {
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
    }
}, {timestamps:true});

const home = new model("home", home);

export default homeSchema;