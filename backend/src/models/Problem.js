import mongoose from "mongoose";

const problemSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true,
    },
    title: {
        type: String,
        required: true,
    },
    difficulty: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    description: {
        text: { type: String, required: true },
        notes: [String],
    },
    examples: [
        {
            input: { type: String, required: true },
            output: { type: String, required: true },
            explanation: String,
        },
    ],
    constraints: [String],
    starterCode: {
        type: Object,
        required: true,
    },
    expectedOutput: {
        type: Object,
        required: true,
    },
    isAddedByUser: {
        type: Boolean,
        default: false,
    },
    // Array of user ObjectIds who own / have access to this problem
    // (replaces single createdBy so the same problem isn't duplicated per user)
    ownedBy: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    ],
    // Original URL this problem was generated from (used for cache-hit matching)
    sourceUrl: {
        type: String,
        default: null,
    },
}, { timestamps: true });

const Problem = mongoose.model("Problem", problemSchema);
export default Problem;
