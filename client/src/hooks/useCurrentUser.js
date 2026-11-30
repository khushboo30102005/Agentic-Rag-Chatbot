import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/userService";

export function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((u) => !cancelled && setUser(u))
      .catch((e) => !cancelled && setError(e));
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, error, loading: !user && !error };
}
