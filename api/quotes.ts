// GET /api/quotes?symbols=AAPL,MSFT
import { finnhubClientFromEnv } from "./_lib/finnhub";
import { handleQuotesRequest } from "./_lib/handlers";

export function GET(request: Request): Promise<Response> {
  return handleQuotesRequest(request, finnhubClientFromEnv());
}
