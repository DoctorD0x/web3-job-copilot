import type { Track } from "./types";

/**
 * Career pages scanned every day. Edit freely: add a company by its ATS and board slug
 * (the last part of its jobs URL, e.g. job-boards.greenhouse.io/<slug>, jobs.lever.co/<slug>, jobs.ashbyhq.com/<slug>).
 * A wrong slug only skips that company; the scan result lists which ones failed.
 */
export type Company = { name: string; ats: "greenhouse" | "lever" | "ashby"; slug: string; track: Track };

export const COMPANIES: Company[] = [
  // Web3: exchanges and infrastructure
  { name: "Coinbase", ats: "greenhouse", slug: "coinbase", track: "web3" },
  { name: "Gemini", ats: "greenhouse", slug: "gemini", track: "web3" },
  { name: "Kraken", ats: "ashby", slug: "kraken.com", track: "web3" },
  { name: "Binance", ats: "lever", slug: "binance", track: "web3" },
  { name: "Crypto.com", ats: "lever", slug: "crypto", track: "web3" },
  { name: "OKX", ats: "lever", slug: "okx", track: "web3" },
  { name: "Consensys", ats: "greenhouse", slug: "consensys", track: "web3" },
  { name: "Chainlink Labs", ats: "ashby", slug: "chainlink-labs", track: "web3" },
  { name: "Ripple", ats: "greenhouse", slug: "ripple", track: "web3" },
  { name: "Wintermute", ats: "greenhouse", slug: "wintermute-trading", track: "web3" },
  { name: "Shakepay", ats: "lever", slug: "shakepay", track: "web3" },
  // Traditional: Canadian tech and fintech
  { name: "Wealthsimple", ats: "ashby", slug: "wealthsimple", track: "traditional" },
  { name: "Clio", ats: "greenhouse", slug: "clio", track: "traditional" },
  { name: "Faire", ats: "greenhouse", slug: "faire", track: "traditional" },
  { name: "Cohere", ats: "ashby", slug: "cohere", track: "traditional" },
  { name: "1Password", ats: "ashby", slug: "1password", track: "traditional" },
  { name: "Lightspeed", ats: "greenhouse", slug: "lightspeedhq", track: "traditional" },
  { name: "Hootsuite", ats: "greenhouse", slug: "hootsuite", track: "traditional" },
  { name: "Thinkific", ats: "greenhouse", slug: "thinkific", track: "traditional" },
  { name: "Koho", ats: "lever", slug: "koho", track: "traditional" },
  { name: "Neo Financial", ats: "lever", slug: "neofinancial", track: "traditional" },
  { name: "Ada", ats: "greenhouse", slug: "ada18", track: "traditional" },
  { name: "Dapper Labs", ats: "greenhouse", slug: "dapperlabs", track: "web3" },
];

// Search terms for keyword-based boards. Broad on purpose: the AI scorer does the real filtering.
export const MOLEDAO_KEYWORDS = ["community", "marketing", "growth", "business development", "BD", "KOL", "customer service", "operation", "partnership", "社区", "市场", "商务"];
export const ADZUNA_QUERIES = ["marketing manager", "growth marketing", "community manager", "partnerships manager", "business development", "customer success", "social media manager", "influencer marketing", "fintech marketing"];
export const REMOTIVE_CATEGORIES = ["marketing", "sales-business", "customer-support"];
