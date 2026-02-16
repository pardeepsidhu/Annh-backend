import db from "../DB/index.js";
import { VideoSchema } from "./video.modle.js";
import { config } from "dotenv";
import fetch from "node-fetch";
import cloudinary from "cloudinary";
import streamifier from "streamifier";



config();
const videosRef = db.collection("videos");

cloudinary.v2.config({
  cloud_name: "testuserpardeep",
  api_key: '157482144426131',
  api_secret: 'jufQCP-rL4cNPUvlaSd4DcYy9x0',
});



export async function uploadVideo(req, res) {
  try {
    const { video_title, tags, visible } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ error: "Video file is required" });
    }

    console.log("Uploading video:", {
      name: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });

    // ✅ Upload video using Cloudinary signed upload
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.v2.uploader.upload_stream(
        {
          resource_type: "video",             // important
          folder: "samples/videos",           // optional folder
          public_id: req.file.originalname.split(".")[0], // optional
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      // Pipe the buffer to Cloudinary
      streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
    });

    const videoUrl = uploadResult.secure_url;

    // ✅ Create Firestore document
    const video = new VideoSchema({
      video_title,
      tags: tags ? tags.split(",").map((t) => t.trim()) : [],
      size: req.file.size,
      visible: visible === "true",
      converted: true,
      user: userId,
    });

    const docRef = await videosRef.add({
      ...video.toFirestore(),
      videoUrl,
    });

    res.json({
      msg: "Video uploaded successfully",
      id: docRef.id,
      videoUrl,
    });
  } catch (err) {
    console.error("Video upload error:", err);
    res.status(500).json({ error: err.message });
  }
}



export async function getVideos(req, res) {
  try {
    let { tag, search, startDate, endDate, visible, limit, page } = req.query;

    limit = parseInt(limit) || 5;
    page = parseInt(page) || 1;

    let query = videosRef;

    console.log(req.query);

    // ✅ Only filter by user in Firestore (simple equality)
    if (req.user?.id) {
      query = query.where("user", "==", req.user.id);
    }

    // ✅ Fetch documents (broad query)
    const snapshot = await query.get();

    let videos = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      videos.push({ id: doc.id, ...data });
    });

    // ✅ Apply manual filters in JS
    if (visible !== undefined) {
      const isVisible = visible === "true";
      videos = videos.filter(v => v.visible === isVisible);
    }

    if (tag) {
      videos = videos.filter(v => (v.tags || []).includes(tag));
    }

    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : new Date("1970-01-01");
      const end = endDate ? new Date(endDate) : new Date();
      videos = videos.filter(v => {
        const uploaded = v.uploaded_date?.toDate ? v.uploaded_date.toDate() : v.uploaded_date;
        return uploaded >= start && uploaded <= end;
      });
    }

    if (search) {
      const keyword = search.toLowerCase();
      videos = videos.filter(v => 
        v.video_title.toLowerCase().includes(keyword) ||
        (v.tags || []).some(t => t.toLowerCase().includes(keyword))
      );
    }

    // ✅ Sort by uploaded_date descending
    videos.sort((a, b) => {
      const aDate = a.uploaded_date?.toDate ? a.uploaded_date.toDate() : a.uploaded_date;
      const bDate = b.uploaded_date?.toDate ? b.uploaded_date.toDate() : b.uploaded_date;
      return bDate - aDate;
    });

    // ✅ Pagination
    const total = videos.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const paginatedVideos = videos.slice(startIndex, startIndex + limit);

    res.json({
      msg: "Videos fetched successfully",
      totalPages,
      currentPage: page,
      videos: paginatedVideos,
      total,
    });
  } catch (err) {
    console.error("Get videos error:", err);
    res.status(500).json({ error: err.message });
  }
}




export async function deleteVideos(req, res) {
  try {
    const { videoIds } = req.body;
    const userId = req.user.id;
   

    if (!Array.isArray(videoIds) || videoIds.length === 0) {
      return res.status(400).json({ error: "No video IDs provided" });
    }

    const snapshot = await videosRef
      .where("__name__", "in", videoIds)
      .where("user", "==", userId)
      .get();

    if (snapshot.empty) {
      return res.status(404).json({ error: "No videos found or unauthorized" });
    }

    const batch = db.batch();
    const deletedVideos = [];

    snapshot.forEach((doc) => {
      batch.delete(doc.ref); 
      deletedVideos.push(doc.id);
    });

   

    // Optional: delete from Cloudinary
    for (const id of deletedVideos) {
      const doc = snapshot.docs.find((d) => d.id === id);
      const videoUrl = doc.data().videoUrl;
      if (videoUrl) {
        const publicId = videoUrl.split("/").pop().split(".")[0];
        try {
         const result =  await cloudinary.v2.uploader.destroy(`samples/videos/${publicId}`, {
            resource_type: "video",
          });
          console.log("deleted from cloudanary",result)
        } catch (err) {
          console.warn(`Cloudinary deletion failed for ${id}:`, err.message);
        }
      }
    }


     await batch.commit();
     
    res.json({ msg: "Videos deleted successfully", deletedVideos });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}
