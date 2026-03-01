import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { sessionApi } from "../api/sessions";

export const useCreateSession = () => {
  const result = useMutation({
    mutationKey: ["createSession"],
    mutationFn: sessionApi.createSession,
    onSuccess: () => toast.success("Session created successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to create room"),
  });

  return result;
};

export const useActiveSessions = () => {
  const result = useQuery({
    queryKey: ["activeSessions"],
    queryFn: sessionApi.getActiveSessions,
  });

  return result;
};

export const useMyRecentSessions = () => {
  const result = useQuery({
    queryKey: ["myRecentSessions"],
    queryFn: sessionApi.getMyRecentSessions,
  });

  return result;
};

export const useSessionById = (id) => {
  const result = useQuery({
    queryKey: ["session", id],
    queryFn: () => sessionApi.getSessionById(id),
    enabled: !!id,
    refetchInterval: 5000, // refetch every 5 seconds to detect session status changes
  });

  return result;
};

export const useJoinSession = () => {
  const result = useMutation({
    mutationKey: ["joinSession"],
    mutationFn: sessionApi.joinSession,
    onSuccess: () => toast.success("Joined session successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to join session"),
  });

  return result;
};

export const useEndSession = () => {
  const result = useMutation({
    mutationKey: ["endSession"],
    mutationFn: sessionApi.endSession,
    onSuccess: () => toast.success("Session ended successfully!"),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to end session"),
  });

  return result;
};

export const useDeleteSession = () => {
  const queryClient = useQueryClient();
  const result = useMutation({
    mutationKey: ["deleteSession"],
    mutationFn: sessionApi.deleteSession,
    onSuccess: () => {
      toast.success("Session deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["myRecentSessions"] });
      queryClient.invalidateQueries({ queryKey: ["activeSessions"] });
    },
    onError: (error) => toast.error(error.response?.data?.message || "Failed to delete session"),
  });

  return result;
};

export const useSendAiMessage = () => {
  const result = useMutation({
    mutationKey: ["sendAiMessage"],
    mutationFn: ({ id, data }) => sessionApi.sendAiMessage(id, data),
    onError: (error) => toast.error(error.response?.data?.message || "Failed to communicate with AI"),
  });

  return result;
};

export const useRateSession = () => {
  const queryClient = useQueryClient();
  const result = useMutation({
    mutationKey: ["rateSession"],
    mutationFn: ({ id, rating }) => sessionApi.rateSession(id, rating),
    onSuccess: () => {
      toast.success("Rating submitted!");
      queryClient.invalidateQueries({ queryKey: ["myRecentSessions"] });
      queryClient.invalidateQueries({ queryKey: ["activeSessions"] });
    },
    onError: (error) => toast.error(error.response?.data?.message || "Failed to submit rating"),
  });
  return result;
};

export const useMyInterviewSessions = () => {
  const result = useQuery({
    queryKey: ["myInterviewSessions"],
    queryFn: sessionApi.getMyInterviewSessions,
  });
  return result;
};
