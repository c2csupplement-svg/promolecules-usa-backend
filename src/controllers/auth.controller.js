import Auth from "../models/auth.model.js";
import { passwordEncrypt, passwordDecrypt } from "../utils/bcrypt.js";
import jwtToken from "../utils/jwt.js";
import Log from "../models/log.model.js";

export const signup = async (req, res) => {
    try {
        const { name, password, email, role } = req.body;

        if (!name?.trim() || !password?.trim() || !email?.trim() || !role?.trim()) {
            return res.status(400).json({ success: false, message: "Name, password, and email is required." });
        }

        const duplicateEmail = await Auth.findOne({ email: email });

        if (duplicateEmail) {
            return res.status(400).json({ success: false, message: "Duplicate Email" })
        }

        const encryptedPassword = await passwordEncrypt(password);

        if (!encryptedPassword) {
            return res.status(500).json({ success: false, message: "Something went wrong on password encrypt." });
        }

        const user = await Auth.create({
            name: name?.trim(),
            email: email?.trim(),
            password: encryptedPassword,
            role: role?.trim(),
            status: true,
        })

        if (!user) {
            return res.status(401).json({ success: false, message: "Access not granted." });
        }

        user.password = undefined;

        const token = await jwtToken(user);

        return res.status(200).json({ success: false, message: "Access granted.", token: token });

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const hashpassword = req.user?.password;
        const userName = req.user?.name;
        const userId = req.user?._id;


        if (!req.user?.status) {
            return res.status(401).json({ success: false, message: "In-Active user" });
        }

        if (!email?.trim() || !password?.trim()) {
            return res.status(400).json({ success: false, message: "Email and password both are required." });
        }

        const decryptPassword = await passwordDecrypt(password, hashpassword);

        if (!decryptPassword) {
            return res.status(401).json({ success: false, message: "Incorrect password." });
        }

        req.user.password = undefined;

        const token = await jwtToken(req?.user);

        await Log.create({
            name: userName,
            userId: userId,
            email: email,
            action: "Login"
        })

        return res.status(200).json({ success: true, message: "Access granted.", token: token });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const forgetPassword = async (req, res) => {
    try {
        const { email, password, newpassword } = req.body;
        const hashpassword = req.user?.password;
        const id = req.user?._id

        if (!email?.trim() || !password?.trim() || newpassword?.trim()) {
            return res.status(400).json({ success: false, message: "Email, old password and new password is required." });
        }

        const decryptPassword = await passwordDecrypt(password, hashpassword);

        if (!decryptPassword) {
            return res.status(401).json({ success: false, message: "Old password is inccorrect" });
        }

        const encryptPassword = await passwordEncrypt(password);

        if (!encryptPassword) {
            return res.status(500).json({ success: false, message: "Something went wrong in password" });
        }

        const auth = await Auth.findByIdAndUpdate(id, { password: encryptPassword });

        if (!auth) {
            return res.status(500).json({ success: false, message: "Password not update." });
        }

        return res.status(200).json({ success: true, message: "Password update successfully" })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const addUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const tokenRole = req.user?.role;
        const userName = req.user?.name;
        const userId = req.user?._id;
        const adminemail = req.user?.email;

        if (tokenRole !== "admin") {
            return res.status(403).json({ success: false, message: "Not Authenticated" })
        }

        const duplicateEmail = await Auth.findOne({ email: email });

        if (duplicateEmail) {
            return res.status(400).json({ success: false, message: "Duplicate Email" })
        }

        if (!name?.trim() || !email?.trim() || !password?.trim() || !role?.trim()) {
            return res.status(400).json({ success: false, message: "Name, email, password and role are required." });
        }

        const encryptedPassword = await passwordEncrypt(password);

        if (!encryptedPassword) {
            return res.status(500).json({ success: false, message: "Something went wrong on password encrypt." });
        }

        const user = await Auth.create({
            name: name?.trim(),
            email: email?.trim(),
            password: encryptedPassword,
            role: role?.trim(),
            status: true,
        })

        if (!user) {
            return res.status(401).json({ success: false, message: "User not add." });
        }

        await Log.create({
            name: userName,
            userId: userId,
            email: adminemail,
            action: `Admin add ${name}`
        })

        return res.status(200).json({ success: true, message: "User add successfully", });

    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const updateStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.user;
        const userName = req.user?.name;
        const adminId = req.user?._id;
        const email = req.user?.email;

        if (role !== "admin") {
            return res.status(403).json({ success: false, message: "Not Authenticated" })
        }

        if (!userId) {
            return res.status(400).json({ success: false, message: "User id is required." });
        }

        const user = await Auth.findById(userId);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        user.status = !user.status;

        await Log.create({
            name: userName,
            userId: adminId,
            email: email,
            action: `Admin update status: ${user.name}`
        })

        await user.save();

        return res.status(200).json({ success: true, message: "User Status update successfully." })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.user;
        const userName = req.user?.name;
        const adminId = req.user?._id;
        const email = req.user?.email;

        if (role !== "admin") {
            return res.status(403).json({ success: false, message: "Not Authenticated" })
        }

        if (!userId) {
            return res.status(400).json({ success: false, message: "User id is required." });
        }

        const user = await Auth.findByIdAndDelete(userId);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        await Log.create({
            name: userName,
            userId: adminId,
            email: email,
            action: `Admin Remove: ${user.name}`
        })

        return res.status(200).json({ success: true, message: "User delete successfully." })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}