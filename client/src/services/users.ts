import { apiRequest } from "./api";
import type { ProfileInput, User } from "../types/user";

type UserResponse = {
  data: User;
};

export async function getMyProfile() {
  const response = await apiRequest<UserResponse>("/users/me");
  return response.data;
}

export async function updateMyProfile(input: ProfileInput) {
  const response = await apiRequest<UserResponse>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data;
}
