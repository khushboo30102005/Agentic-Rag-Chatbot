import { apiClient } from "./apiClient";
import { env } from "../lib/env";

export async function getCurrentUser() {
  if (env.isMocked("user")) {
    const { mockUser } = await import("../mocks/user.mock");
    return mockUser;
  }
  const { data } = await apiClient.get("/auth/me");
  return data;
}
