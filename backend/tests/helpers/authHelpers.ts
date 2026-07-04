import { signAccessToken } from "../../src/utils/tokens";

export function bearer(userId: string, role: "USER" | "ARTIST" | "ADMIN" = "USER"): string {
  return `Bearer ${signAccessToken({ sub: userId, role })}`;
}
