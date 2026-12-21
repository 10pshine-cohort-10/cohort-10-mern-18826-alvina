import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import * as authApi from "../api/authApi";
import {
  getToken,
  setUnAuthorizeHandler,
  setToken,
  clearToken,
  TOKEN_CHANGED_EVENT,
} from "../api/client";
import { AuthContext } from "./authContext.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [sessionError, setSessionError] = useState(null);
  const [loading, setLoading] = useState(() => {
    return Boolean(getToken());
  });
  const authAttempt = useRef(0);
  const restoreAttempt = useRef(0);

  useEffect(() => {
    setUnAuthorizeHandler(() => {
      restoreAttempt.current += 1;
      clearToken();
      authAttempt.current += 1;
      setUser(null);
      setSessionError(null);
      setLoading(false);
    });
    return () => setUnAuthorizeHandler(null);
  }, []);

  const restoreSession = useCallback(async () => {
    const attempt = ++restoreAttempt.current;
    setSessionError(null);
    const authAtStart = authAttempt.current;
    setLoading(Boolean(getToken()));

    try {
      for (;;) {
        const attemptToken = getToken();
        if (
          !attemptToken ||
          attempt !== restoreAttempt.current ||
          authAtStart !== authAttempt.current
        )
          return;

        setLoading(true);

        try {
          const profile = await authApi.getProfile(attemptToken);
          if (
            attempt !== restoreAttempt.current ||
            authAtStart !== authAttempt.current ||
            getToken() !== attemptToken
          )
            continue;

          setUser(profile);
          setSessionError(null);
          setLoading(false);
          return;
        } catch (error) {
          if (
            attempt !== restoreAttempt.current ||
            authAtStart !== authAttempt.current ||
            getToken() !== attemptToken
          )
            continue;

          if (error?.status === 401 || error?.status === 403) {
            clearToken();
            if (
              attempt === restoreAttempt.current &&
              authAtStart === authAttempt.current
            ) {
              setUser(null);
              setSessionError(null);
              setLoading(false);
            }
          } else if (
            attempt === restoreAttempt.current &&
            authAtStart === authAttempt.current
          ) {
            setSessionError(
              "We could not restore your session. Please try again.",
            );
            setLoading(false);
          }
          return;
        }
      }
    } finally {
      if (
        attempt === restoreAttempt.current &&
        authAtStart === authAttempt.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== "token" && event.key !== null) return;
      restoreAttempt.current += 1;
      authAttempt.current += 1;
      setUser(null);
      setSessionError(null);
      // event.newValue purana ho sakta hai, isliye abhi wala token parho
      const token = getToken();
      setLoading(Boolean(token));
      if (token) void restoreSession();
    };

    const handleTokenChange = (event) => {
      if (event.detail?.source === "auth") return;
      restoreAttempt.current += 1;
      authAttempt.current += 1;
      const nextToken = event.detail?.token ?? null;
      setUser(null);
      setSessionError(null);
      setLoading(Boolean(nextToken));
      if (nextToken) void restoreSession();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(TOKEN_CHANGED_EVENT, handleTokenChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(TOKEN_CHANGED_EVENT, handleTokenChange);
    };
  }, [restoreSession]);

  useEffect(() => {
    const restoreTimer = setTimeout(restoreSession, 0);
    return () => clearTimeout(restoreTimer);
  }, [restoreSession]);

  const signIn = useCallback(async (credentials) => {
    restoreAttempt.current += 1;
    const attempt = ++authAttempt.current;
    try {
      const { user: loggedInUser, token } = await authApi.login(credentials);
      if (attempt !== authAttempt.current) return;
      if (!setToken(token, "auth")) {
        throw new Error(
          "Could not save your session. Please allow browser storage and try again.",
        );
      }
      setSessionError(null);
      setUser(loggedInUser);
      setLoading(false);
    } catch (error) {
      console.error("Sign-in failed:", error);
      throw error;
    }
  }, []);

  const signUp = useCallback(async (details) => {
    restoreAttempt.current += 1;
    const attempt = ++authAttempt.current;
    try {
      const { user: newUser, token } = await authApi.register(details);
      if (attempt !== authAttempt.current) return;
      if (!setToken(token, "auth")) {
        throw new Error(
          "Could not save your session. Please allow browser storage and try again.",
        );
      }
      setSessionError(null);
      setUser(newUser);
      setLoading(false);
    } catch (error) {
      console.error("Sign-up failed:", error);
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    restoreAttempt.current += 1;
    authAttempt.current += 1;
    const logoutRequest = authApi.logout();
    clearToken();
    setUser(null);
    try {
      await Promise.race([
        logoutRequest,
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
    } catch (error) {
      console.warn("Server logout failed:", error);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      retrySession: restoreSession,
      signIn,
      signUp,
      signOut,
    }),
    [user, loading, sessionError, restoreSession, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
