import { useUser, useAuth } from "@clerk/clerk-react";
import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router";
import { setAuthTokenGetter } from "./lib/axios";
import HomePage from "./pages/HomePage";

import { Toaster } from "react-hot-toast";
import DashboardPage from "./pages/DashboardPage";
import IntervieweeDashboardPage from "./pages/IntervieweeDashboardPage";
import ProblemPage from "./pages/ProblemPage";
import ProblemsPage from "./pages/ProblemsPage";
import SessionPage from "./pages/SessionPage";

import { useCurrentUser, useUpdateUserRole } from "./hooks/useUser";

function App() {
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const updateRoleMutation = useUpdateUserRole();

  // Register the token getter immediately whenever getToken changes (no race condition)
  setAuthTokenGetter(getToken);

  // Fetch current user from DB — only when signed in
  const { data: currentUserData } = useCurrentUser();

  // Sync pending role (chosen on homepage before sign-in) to DB once after sign-in
  useEffect(() => {
    if (!isSignedIn || !currentUserData) return;
    const pendingRole = localStorage.getItem("pendingRole");
    if (pendingRole && ["interviewer", "interviewee"].includes(pendingRole)) {
      if (currentUserData.user?.role !== pendingRole) {
        updateRoleMutation.mutate(pendingRole, {
          onSuccess: () => localStorage.removeItem("pendingRole"),
          onError: () => localStorage.removeItem("pendingRole"),
        });
      } else {
        localStorage.removeItem("pendingRole");
      }
    }
  }, [isSignedIn, currentUserData]);

  if (!isLoaded) return null;

  // Determine dashboard route based on DB role
  const userRole = currentUserData?.user?.role;
  const isInterviewee = userRole === "interviewee";

  return (
    <>
      <Routes>
        <Route path="/" element={!isSignedIn ? <HomePage /> : <Navigate to={"/dashboard"} />} />

        {/* Interviewer dashboard */}
        <Route
          path="/dashboard"
          element={
            isSignedIn ? (
              isInterviewee ? <Navigate to="/interviewee-dashboard" /> : <DashboardPage />
            ) : (
              <Navigate to={"/"} />
            )
          }
        />

        {/* Interviewee dashboard */}
        <Route
          path="/interviewee-dashboard"
          element={
            isSignedIn ? (
              !isInterviewee && userRole ? <Navigate to="/dashboard" /> : <IntervieweeDashboardPage />
            ) : (
              <Navigate to={"/"} />
            )
          }
        />

        <Route path="/problems" element={isSignedIn ? <ProblemsPage /> : <Navigate to={"/"} />} />
        <Route path="/problem/:id" element={isSignedIn ? <ProblemPage /> : <Navigate to={"/"} />} />
        <Route path="/session/:id" element={isSignedIn ? <SessionPage /> : <Navigate to={"/"} />} />
      </Routes>

      <Toaster toastOptions={{ duration: 3000 }} />
    </>
  );
}

export default App;
