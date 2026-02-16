export class VideoSchema {
  constructor({ video_title, tags = [], size, visible = true, uploaded_date = new Date(), converted = false, user }) {
    if (!video_title || !user) {
      throw new Error("Video title and user are required");
    }

    this.video_title = video_title;
    this.tags = tags;
    this.size = size;
    this.visible = visible;
    this.uploaded_date = uploaded_date;
    this.converted = converted;
    this.user = user;
  }

  toFirestore() {
    return {
      video_title: this.video_title,
      tags: this.tags,
      size: this.size,
      visible: this.visible,
      uploaded_date: this.uploaded_date,
      converted: this.converted,
      user: this.user,
    };
  }
}
