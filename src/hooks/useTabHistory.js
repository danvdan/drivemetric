/**
 * useTabHistory
 * Maintains a per-tab navigation stack so tapping a bottom tab returns
 * to where you were within that tab, and re-tapping the active tab
 * scrolls back to that tab's root route.
 */
import { useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export function useTabHistory(tabRoots) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Map of tabRoot → last visited path within that tab
  const history = useRef({});

  // Determine which tab is currently active
  const activeTab = tabRoots.find((root) => pathname === root || pathname.startsWith(root + "/")) || null;

  const handleTabPress = useCallback(
    (tabRoot) => {
      const isActive = activeTab === tabRoot;

      if (isActive) {
        // Re-tap: reset to root of this tab
        history.current[tabRoot] = tabRoot;
        navigate(tabRoot, { replace: true });
      } else {
        // Switching tabs: restore last position or go to root
        const dest = history.current[tabRoot] || tabRoot;
        navigate(dest, { replace: false });
      }
    },
    [activeTab, navigate]
  );

  // Call this whenever you push a route within a tab to track it
  const recordPath = useCallback(
    (path) => {
      if (activeTab) {
        history.current[activeTab] = path;
      }
    },
    [activeTab]
  );

  return { activeTab, handleTabPress, recordPath };
}