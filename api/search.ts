// GET /api/search?q=apple
import { finnhubClientFromEnv } from "./_lib/finnhub";
import { handleSearchRequest } from "./_lib/handlers";

export function GET(request: Request): Promise<Response> {
  return handleSearchRequest(request, finnhubClientFromEnv());
}
