import { Router } from "express";
import { uploadVideo, getVideos, deleteVideos } from "./video.service.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.middleware.js";

const router = Router();

router.post("/upload", authenticate, upload.single("video"), uploadVideo);
router.get("/my", authenticate, getVideos);
router.delete("/delete", authenticate, deleteVideos);


export { router as VideoRouter };
