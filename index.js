
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import databaseConfig from "./src/config/db.config.js";

import authRoutes from "./src/router/auth.routes.js";
import productRoutes from "./src/router/product.routes.js";
import productCategoryRoutes from "./src/router/productCategory.routes.js";
import languageRoutes from "./src/router/language.routes.js";
import homeRoutes from "./src/router/home.routes.js";
import faqRoutes from "./src/router/faqs.routes.js";
import distributorContactRoutes from "./src/router/distributorEnquire.routes.js";
import distributorRoutes from "./src/router/distributor.routes.js";
import contactRoutes from "./src/router/contact.routes.js";
import blogCategoryRoutes from "./src/router/blogCategory.routes.js";
import blogRoutes from "./src/router/blog.routes.js";
import bannerRoutes from "./src/router/banner.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend API is running."
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/product", productRoutes);
app.use("/api/product-category", productCategoryRoutes);
app.use("/api/language", languageRoutes);
app.use("/api/home", homeRoutes);
app.use("/api/faq", faqRoutes);
app.use("/api/distributor-contact", distributorContactRoutes);
app.use("/api/distributor", distributorRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/blog-category", blogCategoryRoutes);
app.use("/api/blog", blogRoutes);
app.use("/api/banner", bannerRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found."
    });
});

const startServer = async () => {
    try {
        await databaseConfig();

        app.listen(PORT, () => {
            console.log(`Backend running on PORT: ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
