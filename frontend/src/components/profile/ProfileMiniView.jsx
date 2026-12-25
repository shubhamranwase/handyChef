import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, UserCircle } from "lucide-react";
import VerificationBanner from "../ui/VerificationBanner";
import { useAuth } from "../../context/authContext";

export default function ProfileMiniView() {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const { userData, userImage } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!showMenu) return undefined;

    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [showMenu]);

  return (
    <div
      ref={menuRef}
      className="relative flex flex-col items-center py-2"
      onMouseLeave={() => setShowMenu(false)}
    >
      <button
        type="button"
        onClick={() => setShowMenu((prev) => !prev)}
        aria-label="Open profile menu"
        aria-expanded={showMenu}
        className="icon-btn flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-surface-card shadow-card hover:border-primary-500"
      >
        {userImage ? (
          <img
            className="h-full w-full object-cover"
            src={userImage}
            alt="Profile"
          />
        ) : (
          <UserCircle className="h-7 w-7 text-content-secondary" />
        )}
      </button>

      {showMenu && (
        <div className="animate-pop-out absolute right-0 top-full z-50 flex min-w-56 flex-col items-center gap-2.5 rounded-2xl border border-border-subtle bg-surface-card p-4 text-sm shadow-popover">
          <p className="m-0 px-2 text-center font-semibold text-content-primary">
            {userData?.name || "User"}
          </p>

          <button
            type="button"
            onClick={() => {
              setShowMenu(false);
              navigate("/profile");
            }}
            className="btn-interactive group flex w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-2 text-sm font-medium text-content-primary hover:border-primary-500 hover:bg-primary-500 hover:text-content-inverse"
          >
            Manage Account
            {userData && !userData.isAccountVerified && (
              <AlertCircle className="h-4 w-4 text-content-error transition-colors duration-200 group-hover:text-content-inverse" />
            )}
          </button>

          {userData && !userData.isAccountVerified && (
            <VerificationBanner compact />
          )}
        </div>
      )}
    </div>
  );
}
