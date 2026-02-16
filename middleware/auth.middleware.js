import jwt from "jsonwebtoken";
import {config} from "dotenv"
config()


const JWT_SECRET = process.env.JWT_SECRET 

export const authenticate = (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;

    if (!authHeader) return res.status(401).json({ error: "Authorization header missing" });

    const token = authHeader.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Token missing" });

    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = decoded; 
    next();
  } catch (err) {
    console.error(err);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};
