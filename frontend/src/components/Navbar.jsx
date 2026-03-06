import { Link, useLocation, useNavigate } from "react-router";
import { BookOpenIcon, LayoutDashboardIcon, LightbulbIcon, BriefcaseIcon, CodeIcon, ChevronDownIcon } from "lucide-react";
import { UserButton } from "@clerk/clerk-react";
import { useCurrentUser, useUpdateUserRole } from "../hooks/useUser";
import { useState } from "react";

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const { data: currentUserData } = useCurrentUser();
  const updateRoleMutation = useUpdateUserRole();

  const userRole = currentUserData?.user?.role;
  const isInterviewee = userRole === "interviewee";

  const isActive = (path) => location.pathname === path;

  const handleRoleSwitch = (newRole) => {
    setShowRoleMenu(false);

    // If on a session page, don't navigate — stay so the auto-join can trigger
    const onSessionPage = location.pathname.startsWith("/session/");

    updateRoleMutation.mutate(newRole, {
      onSuccess: () => {
        if (onSessionPage && newRole === "interviewee") {
          // Stay on the session page — the auto-join effect will pick this up
          window.location.reload();
        } else {
          navigate(newRole === "interviewee" ? "/interviewee-dashboard" : "/dashboard");
        }
      },
    });
  };

  return (
    <nav className="bg-base-100/80 backdrop-blur-md border-b border-primary/20 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto p-4 flex items-center justify-between">
        {/* LOGO */}
        <Link
          to="/"
          className="group flex items-center gap-3 hover:scale-105 transition-transform duration-200"
        >
          <div className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-lg ">
            <LightbulbIcon className="size-6 text-yellow-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.8)]" fill="currentColor" />
          </div>

          <div className="flex flex-col">
            <span className="font-black text-xl bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent font-mono tracking-wider">
              HInt
            </span>
            <span className="text-xs text-base-content/60 font-medium -mt-1">Help Interviewer</span>
          </div>
        </Link>

        <div className="flex items-center gap-1">
          {/* Only show Problems and Dashboard links for interviewers */}
          {!isInterviewee && (
            <>
              <Link
                to={"/problems"}
                className={`px-4 py-2.5 rounded-lg transition-all duration-200 
                  ${isActive("/problems")
                    ? "bg-primary text-primary-content"
                    : "hover:bg-base-200 text-base-content/70 hover:text-base-content"
                  }
                  `}
              >
                <div className="flex items-center gap-x-2.5">
                  <BookOpenIcon className="size-4" />
                  <span className="font-medium hidden sm:inline">Problems</span>
                </div>
              </Link>

              <Link
                to={"/dashboard"}
                className={`px-4 py-2.5 rounded-lg transition-all duration-200 
                  ${isActive("/dashboard")
                    ? "bg-primary text-primary-content"
                    : "hover:bg-base-200 text-base-content/70 hover:text-base-content"
                  }
                  `}
              >
                <div className="flex items-center gap-x-2.5">
                  <LayoutDashboardIcon className="size-4" />
                  <span className="font-medium hidden sm:inline">Dashboard</span>
                </div>
              </Link>
            </>
          )}

          {/* Interviewee dashboard link */}
          {isInterviewee && (
            <Link
              to={"/interviewee-dashboard"}
              className={`px-4 py-2.5 rounded-lg transition-all duration-200 
                ${isActive("/interviewee-dashboard")
                  ? "bg-secondary text-secondary-content"
                  : "hover:bg-base-200 text-base-content/70 hover:text-base-content"
                }`}
            >
              <div className="flex items-center gap-x-2.5">
                <LayoutDashboardIcon className="size-4" />
                <span className="font-medium hidden sm:inline">My Interviews</span>
              </div>
            </Link>
          )}

          {/* Role badge + switch dropdown */}
          {userRole && (
            <div className="relative ml-1">
              <button
                onClick={() => setShowRoleMenu((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-base-200 hover:bg-base-300 transition-colors text-xs font-semibold"
              >
                {isInterviewee ? (
                  <CodeIcon className="size-3.5 text-secondary" />
                ) : (
                  <BriefcaseIcon className="size-3.5 text-primary" />
                )}
                <span className="hidden sm:inline capitalize">{userRole}</span>
                <ChevronDownIcon className="size-3" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 top-full mt-1 bg-base-100 border border-base-300 rounded-xl shadow-xl w-52 z-50 overflow-hidden">
                  <div className="p-3 border-b border-base-300">
                    <p className="text-xs text-base-content/50 font-medium">Switch role</p>
                  </div>
                  <button
                    onClick={() => handleRoleSwitch("interviewer")}
                    disabled={userRole === "interviewer" || updateRoleMutation.isPending}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-base-200 transition-colors disabled:opacity-50"
                  >
                    <BriefcaseIcon className="size-4 text-primary" />
                    <div className="text-left">
                      <p className="text-sm font-semibold">Interviewer</p>
                      <p className="text-xs text-base-content/50">Create sessions</p>
                    </div>
                    {userRole === "interviewer" && (
                      <span className="ml-auto text-primary text-xs">✓</span>
                    )}
                  </button>
                  <button
                    onClick={() => handleRoleSwitch("interviewee")}
                    disabled={userRole === "interviewee" || updateRoleMutation.isPending}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-base-200 transition-colors disabled:opacity-50"
                  >
                    <CodeIcon className="size-4 text-secondary" />
                    <div className="text-left">
                      <p className="text-sm font-semibold">Interviewee</p>
                      <p className="text-xs text-base-content/50">Join sessions & track scores</p>
                    </div>
                    {userRole === "interviewee" && (
                      <span className="ml-auto text-secondary text-xs">✓</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="ml-3 mt-2">
            <UserButton />
          </div>
        </div>
      </div>
    </nav>
  );
}
export default Navbar;
