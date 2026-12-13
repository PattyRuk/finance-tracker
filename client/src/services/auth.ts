import { apiRequest } from "./api";
import type { Credentials, User } from "../types/user";

type UserResponse = {
  data: User;
};

export async function getCurrentUser() {
  const response = await apiRequest<UserResponse>("/auth/me");
  return response.data;
}

export async function login(credentials: Credentials) {
  const response = await apiRequest<UserResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  return response.data;
}

export async function register(credentials: Credentials) {
  const response = await apiRequest<UserResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  return response.data;
}

export async function logout() {
  await apiRequest<void>("/auth/logout", {
    method: "POST",
  });
}
