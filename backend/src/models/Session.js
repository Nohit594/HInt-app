import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["technical", "managerial"],
      default: "technical",
    },
    jobRole: {
      type: String,
      required: function () { return this.type === "managerial"; },
    },
    level: {
      type: String,
      required: function () { return this.type === "managerial"; },
    },
    topics: {
      type: String,
      required: function () { return this.type === "managerial"; },
    },
    aiRating: {
      type: String,
      default: "",
    },
    intervieweeRating: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    problem: {
      type: String,
      required: function () { return this.type === "technical"; },
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: function () { return this.type === "technical"; },
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },
    // stream video call ID
    callId: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Session = mongoose.model("Session", sessionSchema);

export default Session;
