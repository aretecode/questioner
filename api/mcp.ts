import {
  createMcpPreflightResponse,
  handleMcpWebRequest,
} from "../src/http-routing";

async function handleMcpRequest(request: Request) {
  return handleMcpWebRequest(request, {
    env: process.env,
    requestUrl: new URL("/mcp", request.url),
  });
}

export function OPTIONS() {
  return createMcpPreflightResponse();
}

export const GET = handleMcpRequest;
export const POST = handleMcpRequest;
export const DELETE = handleMcpRequest;
