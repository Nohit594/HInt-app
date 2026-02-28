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
        type: Object, // Map of language -> code string
        required: true,
    },
    expectedOutput: {
        type: Object, // Map of language -> output string
        required: true,
    },
    isAddedByUser: {
        type: Boolean,
        default: false,
    },
}, { timestamps: true });

const Problem = mongoose.model("Problem", problemSchema);
export default Problem;
