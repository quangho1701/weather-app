import "server-only";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}
export function errorResponse(error: unknown): Response {
  let status = 500;
  let body: { code: string; message: string; fields?: Record<string, string[]> } = {
    code: "INTERNAL_ERROR", message: "Something went wrong. Please try again.",
  };
  if (error instanceof AppError) {
    status = error.status;
    body = { code: error.code, message: error.message };
  } else if (error instanceof ZodError) {
    status = 400;
    const fields: Record<string, string[]> = {};
    for (const issue of error.issues) (fields[issue.path.join(".") || "input"] ??= []).push(issue.message);
    body = { code: "INVALID_INPUT", message: "Check your input and try again.", fields };
  }
  return Response.json({ error: body }, { status, headers: { "Cache-Control": "no-store" } });
}
export function jsonResponse(data: unknown) {
  // Provider cache retains retrieval metadata; browsers must not reuse coordinate URLs.
  return Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
}
