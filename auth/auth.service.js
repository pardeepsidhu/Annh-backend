import express from "express";
import db from "../DB/index.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { UserSchema } from "./user.model.js";
import {config} from "dotenv"
import { upload } from "../middleware/multer.middleware.js";
config()

const router = express.Router();
const usersRef = db.collection("users");

const JWT_SECRET = process.env.JWT_SECRET 

export  async function signup(req, res)  {
  try {
    const { name, email, password } = req.body;

    // ✅ Check if user exists
    console.log("file",req.file)
    let profileUrl = null;

   
    const snapshot = await usersRef.where("email", "==", email).get();
    if (!snapshot.empty) {
      return res.status(400).json({ error: "User already exists" });
    }

    

    // ✅ Upload to Cloudinary if image is provided
    if (req.file) {
      const formData = new FormData();
      formData.append(
        "file",
        `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
      );
      formData.append("upload_preset", "ml_default");

      const uploadResponse = await fetch(
        "https://api.cloudinary.com/v1_1/testUserPardeep/image/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await uploadResponse.json();
      if (data.url) {
        profileUrl = data?.url;
      } else {
        console.log("Cloudinary upload failed:", data);
      }
    }

    // ✅ Create new user document
    const user = new UserSchema({
      name,
      email,
      password,
      profileUrl,
    });

    await user.hashPassword();
    const docRef = await usersRef.add(user.toFirestore());

    res.json({
      msg: "User registered successfully",
      id: docRef.id,
      profileUrl,
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(400).json({ error: err.message });
  }
}

export async function Signin  (req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

    const snapshot = await usersRef.where("email", "==", email).get();
    if (snapshot.empty) return res.status(400).json({ error: "Invalid credentials" });

    const userDoc = snapshot.docs[0];
    const user = userDoc.data();

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: userDoc.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });

    res.json({
      msg: "Signin successful",
      token,
      user: { id: userDoc.id, name: user.name, email: user.email }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }

}

export async function getMe (req, res) {
  try {
    const userId = req.user.id;

    const userDoc = await usersRef.doc(userId).get();
    if (!userDoc.exists) return res.status(404).json({ error: "User not found" });

    const user = userDoc.data();
    console.log(user)
    res.json({ id: userDoc.id, name: user.name, email: user.email,profileUrl:user.profileUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}
