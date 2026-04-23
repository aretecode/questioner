import { createHealthResponse } from "../src/http-routing";

export function GET() {
  return createHealthResponse();
}
