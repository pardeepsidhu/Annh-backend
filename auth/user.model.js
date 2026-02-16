import bcrypt from "bcrypt";

export class UserSchema {
  constructor({ name, email, password ,profileUrl}) {
    if (!name || !email || !password) {
      throw new Error("Name, email, and password are required");
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters long");
    }

    this.name = name;
    this.email = email;
    this.profileUrl=profileUrl
    this.password = password; // raw password for now
    this.createdAt = new Date();
  }

  // Hash password before saving to Firestore
  async hashPassword() {
    this.password = await bcrypt.hash(this.password, 10);
  }

  // Convert object to Firestore-ready plain object
  toFirestore() {
    return {
      name: this.name,
      email: this.email,
      password: this.password,
      profileUrl:this.profileUrl,
      createdAt: this.createdAt
    };
  }
}
