import bcrypt from "bcryptjs";

import User from "../models/user.model.js";
import { generateToken } from "../lib/utils.js";

export const signup = async (req, res) => {
    try {
        const { username, fullName, email, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof fullName !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim().toLowerCase();

        if (!normalizedUsername || !fullName.trim() || !normalizedEmail) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
            return res.status(400).json({
                message: "Invalid username"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and at most 72 bytes"
            });
        }

        if (fullName.trim().length > 100 || normalizedEmail.length > 255) {
            return res.status(400).json({
                message: "Name or email is too long"
            });
        }

        const existingEmail = await User.findByEmail(
            normalizedEmail
        );

        if (existingEmail) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const existingUsername = await User.findByUsername(
            normalizedUsername
        );

        if (existingUsername) {
            return res.status(409).json({
                message: "Username already taken"
            });
        }

        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(password, salt);

        const newUser = await User.create({
            username: normalizedUsername,
            email: normalizedEmail,
            passwordHash,
            fullName: fullName.trim()
        });

        generateToken(newUser.id, res);

        return res.status(201).json(newUser);

    } catch (error) {
        console.error("Error in signup controller:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email or username already exists"
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Valid email and password are required"
            });
        }

        const user = await User.findByEmail(
            email.trim().toLowerCase()
        );

        if (!user) {
            return res.status(401).json({
                message: "Invalid credentials"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid credentials"
            });
        }

        generateToken(user.id, res);

        const { password_hash, ...safeUser } = user;

        return res.status(200).json(safeUser);

    } catch (error) {
        console.error("Error in login controller:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

export const logout = (req, res) => {
    res.clearCookie("jwt", {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/"
    });

    return res.status(200).json({
        message: "Logged out successfully"
    });
};

export const checkAuth = (req, res) => {
    return res.status(200).json(req.user);
};