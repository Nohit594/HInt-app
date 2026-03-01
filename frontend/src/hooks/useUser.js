import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import { userApi } from "../api/users";

export const useCurrentUser = () => {
    const { isSignedIn } = useUser();
    return useQuery({
        queryKey: ["currentUser"],
        queryFn: userApi.getMe,
        enabled: !!isSignedIn,   // only run when signed in — prevents unauthenticated 401
        staleTime: 5 * 60 * 1000,
        retry: 2,
    });
};

export const useUpdateUserRole = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: ["updateUserRole"],
        mutationFn: (role) => userApi.updateRole(role),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["currentUser"] });
        },
        onError: (error) =>
            toast.error(error.response?.data?.message || "Failed to update role"),
    });
};
