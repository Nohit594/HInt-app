import axiosInstance from "../lib/axios";

export const sessionApi = {
  createSession: async (data) => {
    const response = await axiosInstance.post("/sessions", data);
    return response.data;
  },

  getActiveSessions: async () => {
    const response = await axiosInstance.get("/sessions/active");
    return response.data;
  },
  getMyRecentSessions: async () => {
    const response = await axiosInstance.get("/sessions/my-recent");
    return response.data;
  },

  getSessionById: async (id) => {
    const response = await axiosInstance.get(`/sessions/${id}`);
    return response.data;
  },

  joinSession: async (id) => {
    const response = await axiosInstance.post(`/sessions/${id}/join`);
    return response.data;
  },
  endSession: async (id) => {
    const response = await axiosInstance.post(`/sessions/${id}/end`);
    return response.data;
  },
  getStreamToken: async () => {
    const response = await axiosInstance.get(`/chat/token`);
    return response.data;
  },
  deleteSession: async (id) => {
    const response = await axiosInstance.delete(`/sessions/${id}`);
    return response.data;
  },
  sendAiMessage: async (id, data) => {
    const response = await axiosInstance.post(`/sessions/${id}/ai-chat`, data);
    return response.data;
  },
  rateSession: async (id, rating) => {
    const response = await axiosInstance.post(`/sessions/${id}/rate`, { rating });
    return response.data;
  },
  getMyInterviewSessions: async () => {
    const response = await axiosInstance.get("/sessions/my-interviews");
    return response.data;
  },
};
