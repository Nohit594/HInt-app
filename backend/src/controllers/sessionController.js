import { chatClient, streamClient } from "../lib/stream.js";
import Session from "../models/Session.js";
import Problem from "../models/Problem.js";

export async function createSession(req, res) {
  try {
    const { problem, difficulty, type = "technical", jobRole, level, topics } = req.body;
    const userId = req.user._id;
    const clerkId = req.user.clerkId;

    if (type === "technical") {
      if (!problem || !difficulty) {
        return res.status(400).json({ message: "Problem and difficulty are required for technical sessions" });
      }
    } else if (type === "managerial") {
      if (!jobRole || !level || !topics) {
        return res.status(400).json({ message: "Job Role, Level, and Topics are required for managerial sessions" });
      }
    } else {
      return res.status(400).json({ message: "Invalid session type" });
    }

    // generate a unique call id for stream video
    const callId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    // build session payload
    const sessionData = {
      host: userId,
      callId,
      type,
    };

    if (type === "technical") {
      sessionData.problem = problem;
      sessionData.difficulty = difficulty;
    } else {
      sessionData.jobRole = jobRole;
      sessionData.level = level;
      sessionData.topics = topics;
    }

    // create session in db
    const session = await Session.create(sessionData);

    const streamCustomData = {
      type,
      sessionId: session._id.toString(),
      ...(type === "technical" ? { problem, difficulty } : { jobRole, level, topics })
    };

    // create stream video call
    await streamClient.video.call("default", callId).getOrCreate({
      data: {
        created_by_id: clerkId,
        custom: streamCustomData,
      },
    });

    const channelName = type === "technical" ? `${problem} Session` : `Managerial Interview (${jobRole})`;

    // chat messaging
    const channel = chatClient.channel("messaging", callId, {
      name: channelName,
      created_by_id: clerkId,
      members: [clerkId],
    });

    await channel.create();

    res.status(201).json({ session });
  } catch (error) {
    console.log("Error in createSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// PRIVACY: only returns sessions belonging to the requesting interviewer
export async function getActiveSessions(req, res) {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({ status: "active", host: userId })
      .populate("host", "name profileImage email clerkId")
      .populate("participant", "name profileImage email clerkId")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// Interviewer: sessions they hosted (completed)
export async function getMyRecentSessions(req, res) {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({
      status: "completed",
      host: userId,
    })
      .populate("host", "name profileImage email clerkId")
      .populate("participant", "name profileImage email clerkId")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getMyRecentSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// Interviewee: sessions they participated in (completed), with rating
export async function getMyInterviewSessions(req, res) {
  try {
    const userId = req.user._id;

    const sessions = await Session.find({
      status: { $in: ["completed", "active"] },
      participant: userId,
    })
      .populate("host", "name profileImage email clerkId")
      .populate("participant", "name profileImage email clerkId")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getMyInterviewSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getSessionById(req, res) {
  try {
    const { id } = req.params;

    const session = await Session.findById(id)
      .populate("host", "name email profileImage clerkId")
      .populate("participant", "name email profileImage clerkId");

    if (!session) return res.status(404).json({ message: "Session not found" });

    res.status(200).json({ session });
  } catch (error) {
    console.log("Error in getSessionById controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function joinSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const clerkId = req.user.clerkId;

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    if (session.status !== "active") {
      return res.status(400).json({ message: "Cannot join a completed session" });
    }

    if (session.host.toString() === userId.toString()) {
      return res.status(400).json({ message: "Host cannot join their own session as participant" });
    }

    // Only interviewees can join as participants — interviewers cannot
    if (req.user.role === "interviewer") {
      return res.status(403).json({ message: "Interviewers cannot join a session as participant. Switch your role to Interviewee first." });
    }

    // check if session is already full - has a participant
    if (session.participant) return res.status(409).json({ message: "Session is full" });

    session.participant = userId;
    await session.save();

    const channel = chatClient.channel("messaging", session.callId);
    await channel.addMembers([clerkId]);

    res.status(200).json({ session });
  } catch (error) {
    console.log("Error in joinSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function endSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    // check if user is the host
    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can end the session" });
    }

    // check if session is already completed
    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    // delete stream video call
    const call = streamClient.video.call("default", session.callId);
    await call.delete({ hard: true });

    // delete stream chat channel
    const channel = chatClient.channel("messaging", session.callId);
    await channel.delete();

    session.status = "completed";
    await session.save();

    res.status(200).json({ session, message: "Session ended successfully" });
  } catch (error) {
    console.log("Error in endSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// Interviewer rates the interviewee (1-10) — also ends the session
export async function rateSession(req, res) {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    const userId = req.user._id;

    if (!rating || rating < 1 || rating > 10) {
      return res.status(400).json({ message: "Rating must be between 1 and 10" });
    }

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can rate the session" });
    }

    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    // Delete stream video call
    try {
      const call = streamClient.video.call("default", session.callId);
      await call.delete({ hard: true });
    } catch (_) { /* already deleted or doesn't exist */ }

    // Delete stream chat channel
    try {
      const channel = chatClient.channel("messaging", session.callId);
      await channel.delete();
    } catch (_) { /* already deleted */ }

    session.intervieweeRating = Number(rating);
    session.status = "completed";
    await session.save();

    res.status(200).json({ session, message: "Session rated and ended successfully" });
  } catch (error) {
    console.log("Error in rateSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function deleteSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const session = await Session.findById(id);

    if (!session) return res.status(404).json({ message: "Session not found" });

    // check if user is the host
    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can delete the session" });
    }

    await Session.findByIdAndDelete(id);

    res.status(200).json({ message: "Session deleted successfully" });
  } catch (error) {
    console.log("Error in deleteSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}


export async function getSessionProblem(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const session = await Session.findById(id);
    if (!session) return res.status(404).json({ message: "Session not found" });

    // Only host or participant can access problem data
    const isHost = session.host.toString() === userId.toString();
    const isParticipant = session.participant?.toString() === userId.toString();
    if (!isHost && !isParticipant) {
      return res.status(403).json({ message: "Not authorized to view this session's problem" });
    }

    if (!session.problem) {
      return res.status(404).json({ message: "No problem associated with this session" });
    }

    // Find by title or id — no ownership restriction
    const problem = await Problem.findOne({
      $or: [{ title: session.problem }, { id: session.problem }],
    });

    if (!problem) {
      return res.status(404).json({ message: "Problem data not found" });
    }

    res.status(200).json({ success: true, problem });
  } catch (error) {
    console.log("Error in getSessionProblem controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

import { OpenRouter } from "@openrouter/sdk";

export async function handleAiInterviewChat(req, res) {
  try {
    const { id: sessionId } = req.params;
    const { message, history } = req.body;

    const session = await Session.findById(sessionId);
    if (!session || session.type !== "managerial") {
      return res.status(400).json({ message: "Invalid session or not a managerial session" });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: "OPENROUTER_API_KEY is not configured" });
    }

    const openrouter = new OpenRouter({ apiKey });

    const systemPrompt = `
You are an expert ${session.jobRole} interviewer conducting a managerial/technical interview for a ${session.level} level candidate. 
The topics for this interview are: ${session.topics}.

You are acting as a direct proxy messenger ("the voice") for the human interviewer. The human interviewer will give you instructions on what to ask the candidate.

Your responsibilities:
- Translate the interviewer's instructions into a direct, professional question directed to the candidate.
- NEVER include conversational filler directed at the interviewer (e.g., NEVER say "Sure, I can ask that", "Here is a question").
- The text you generate will be spoken directly to the candidate via Text-to-Speech. It MUST ONLY contain the question itself.

Rules:
- Act entirely as the interviewer speaking to the candidate.
- Do not evaluate the candidate's answers.
- Keep questions conversational, clear, and professional.

Return ONLY a JSON object with this exact structure, do not wrap it in markdown blockticks:
{
  "nextQuestion": "The exact spoken question directed at the candidate, with absolutely no preamble or introductory filler."
}
`;

    const conversationContext = (history || []).map(h => `${h.role === 'model' ? 'Assistant' : h.text.startsWith('Candidate:') ? 'Candidate Transcript' : 'Interviewer'}: ${h.text}`).join('\n');

    const fullPrompt = `${systemPrompt}\n\nHere is the conversation history (including candidate transcripts and previous AI suggestions):\n${conversationContext}\n\nInterviewer's latest instruction to you: "${message}"\n\nGenerate the next question to be spoken directly to the candidate based on the interviewer's instructions. Provide ONLY the requested JSON format.`;

    const stream = await openrouter.chat.send({
      chatGenerationParams: {
        model: "nvidia/nemotron-3-nano-30b-a3b:free",
        messages: [
          {
            role: "user",
            content: fullPrompt
          }
        ],
        stream: true
      }
    });

    let responseText = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        responseText += content;
      }
    }

    let jsonStr = responseText.trim();
    if (jsonStr.startsWith("\`\`\`json")) {
      jsonStr = jsonStr.replace(/^\`\`\`json\n?/, "").replace(/\n?\`\`\`$/, "");
    } else if (jsonStr.startsWith("\`\`\`")) {
      jsonStr = jsonStr.replace(/^\`\`\`\n?/, "").replace(/\n?\`\`\`$/, "");
    }

    const responseData = {};
    try {
      Object.assign(responseData, JSON.parse(jsonStr));
    } catch (e) {
      console.log("Failed to parse AI JSON, returning raw text:", jsonStr);
      responseData.nextQuestion = jsonStr;
    }

    res.status(200).json(responseData);

  } catch (error) {
    console.log("Error in handleAiInterviewChat:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
