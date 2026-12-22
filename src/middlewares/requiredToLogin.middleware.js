
import jwt from "jsonwebtoken";

const securityKey = process.env.securityKey;

const requiredToLogin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({success:false, message: "Please Login"});
        }

        const accessToken = authHeader.split(" ")[1];

        if (!accessToken) {
            return res.status(401).json({success:false, message:"Token is required."});
        }

        const decoded = jwt.verify(accessToken, securityKey);

        req.user = decoded.user;

        return next();

    } catch (err) {
        return res.status(401).json({success:false, message:"Invalid or expired token"});
    }
};

export default requiredToLogin;
