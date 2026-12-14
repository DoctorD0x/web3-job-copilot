import type { Track } from "./types";

/**
 * Career pages scanned every day. Edit freely: add a company by its ATS and board slug
 * (the last part of its jobs URL, e.g. job-boards.greenhouse.io/<slug>, jobs.lever.co/<slug>, jobs.ashbyhq.com/<slug>).
 * A wrong slug only skips that company; the scan result lists which ones failed.
 */
export type Company = { name: string; ats: "greenhouse" | "lever" | "ashby" | "workable" | "breezy" | "smartrecruiters" | "recruitee"; slug: string; track: Track };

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
  // Web3: more exchanges, wallets and infrastructure
  { name: "Circle", ats: "greenhouse", slug: "circle", track: "web3" },
  { name: "Anchorage Digital", ats: "lever", slug: "anchorage", track: "web3" },
  { name: "Fireblocks", ats: "greenhouse", slug: "fireblocks", track: "web3" },
  { name: "Alchemy", ats: "greenhouse", slug: "alchemy", track: "web3" },
  { name: "Uniswap Labs", ats: "ashby", slug: "uniswap", track: "web3" },
  { name: "Phantom", ats: "ashby", slug: "phantom", track: "web3" },
  { name: "Solana Foundation", ats: "lever", slug: "solanafoundation", track: "web3" },
  { name: "Polygon Labs", ats: "greenhouse", slug: "polygonlabs", track: "web3" },
  { name: "Ledger", ats: "lever", slug: "ledger", track: "web3" },
  { name: "Bitpanda", ats: "lever", slug: "bitpanda", track: "web3" },
  { name: "Bitso", ats: "lever", slug: "bitso", track: "web3" },
  { name: "Gate", ats: "lever", slug: "gate", track: "web3" },
  { name: "Bybit", ats: "lever", slug: "bybit", track: "web3" },
  { name: "Kucoin", ats: "lever", slug: "kucoin", track: "web3" },
  { name: "Trust Wallet", ats: "ashby", slug: "trustwallet", track: "web3" },
  { name: "Moonpay", ats: "ashby", slug: "moonpay", track: "web3" },
  { name: "Ondo Finance", ats: "ashby", slug: "ondo", track: "web3" },
  { name: "GRVT", ats: "ashby", slug: "grvt", track: "web3" },
  // Remote-first and global tech (many roles open worldwide)
  { name: "GitLab", ats: "greenhouse", slug: "gitlab", track: "traditional" },
  { name: "Automattic", ats: "greenhouse", slug: "automatticcareers", track: "traditional" },
  { name: "Remote", ats: "greenhouse", slug: "remotecom", track: "traditional" },
  { name: "Deel", ats: "ashby", slug: "deel", track: "traditional" },
  { name: "Zapier", ats: "ashby", slug: "zapier", track: "traditional" },
  { name: "Canonical", ats: "greenhouse", slug: "canonical", track: "traditional" },
  { name: "Supabase", ats: "ashby", slug: "supabase", track: "traditional" },
  { name: "Vercel", ats: "greenhouse", slug: "vercel", track: "traditional" },
  { name: "Stripe", ats: "greenhouse", slug: "stripe", track: "traditional" },
  { name: "Airbnb", ats: "greenhouse", slug: "airbnb", track: "traditional" },
  { name: "Figma", ats: "greenhouse", slug: "figma", track: "traditional" },
  { name: "Datadog", ats: "greenhouse", slug: "datadog", track: "traditional" },
  { name: "Duolingo", ats: "greenhouse", slug: "duolingo", track: "traditional" },
  { name: "Discord", ats: "greenhouse", slug: "discord", track: "traditional" },
  { name: "Reddit", ats: "greenhouse", slug: "reddit", track: "traditional" },
  { name: "Robinhood", ats: "greenhouse", slug: "robinhood", track: "traditional" },
  { name: "Brex", ats: "greenhouse", slug: "brex", track: "traditional" },
  { name: "Affirm", ats: "greenhouse", slug: "affirm", track: "traditional" },
  { name: "Twilio", ats: "greenhouse", slug: "twilio", track: "traditional" },
  { name: "Dropbox", ats: "greenhouse", slug: "dropbox", track: "traditional" },
  { name: "Anthropic", ats: "greenhouse", slug: "anthropic", track: "traditional" },
  { name: "OpenAI", ats: "ashby", slug: "openai", track: "traditional" },
  { name: "Notion", ats: "ashby", slug: "notion", track: "traditional" },
  { name: "Ramp", ats: "ashby", slug: "ramp", track: "traditional" },
  { name: "Linear", ats: "ashby", slug: "linear", track: "traditional" },
  { name: "Plaid", ats: "lever", slug: "plaid", track: "traditional" },
  { name: "Palantir", ats: "lever", slug: "palantir", track: "traditional" },
  { name: "Turing", ats: "greenhouse", slug: "turing", track: "traditional" },
  { name: "micro1", ats: "ashby", slug: "micro1", track: "traditional" },
  { name: "Mercor", ats: "ashby", slug: "mercor", track: "traditional" },
  // Canada: more tech, fintech and banks' digital teams
  { name: "Shopify", ats: "greenhouse", slug: "shopify", track: "traditional" },
  { name: "Wave", ats: "greenhouse", slug: "wavehq", track: "traditional" },
  { name: "Questrade", ats: "greenhouse", slug: "questrade", track: "traditional" },
  { name: "Benevity", ats: "greenhouse", slug: "benevity", track: "traditional" },
  { name: "Jobber", ats: "greenhouse", slug: "jobber", track: "traditional" },
  { name: "Dialogue", ats: "greenhouse", slug: "dialogue", track: "traditional" },
  { name: "League", ats: "greenhouse", slug: "league", track: "traditional" },
  { name: "Coveo", ats: "greenhouse", slug: "coveo", track: "traditional" },
  { name: "Unbounce", ats: "greenhouse", slug: "unbounce", track: "traditional" },
  { name: "Visier", ats: "greenhouse", slug: "visier", track: "traditional" },
  { name: "PointClickCare", ats: "greenhouse", slug: "pointclickcare", track: "traditional" },
  { name: "Properly", ats: "lever", slug: "properly", track: "traditional" },
  { name: "Float", ats: "ashby", slug: "float", track: "traditional" },
  { name: "Borrowell", ats: "lever", slug: "borrowell", track: "traditional" },
  // Asia and Vietnam
  { name: "Grab", ats: "greenhouse", slug: "grab", track: "traditional" },
  { name: "Employment Hero", ats: "greenhouse", slug: "employmenthero", track: "traditional" },
  { name: "Xendit", ats: "lever", slug: "xendit", track: "traditional" },
  { name: "Airwallex", ats: "greenhouse", slug: "airwallex", track: "traditional" },
  { name: "Thunes", ats: "lever", slug: "thunes", track: "traditional" },
  { name: "20four7VA", ats: "breezy", slug: "20four7va", track: "traditional" },
  { name: "Bamboo Works", ats: "breezy", slug: "bambooworks", track: "traditional" },
  // Europe
  { name: "Revolut", ats: "lever", slug: "revolut", track: "traditional" },
  { name: "N26", ats: "greenhouse", slug: "n26", track: "traditional" },
  { name: "Wise", ats: "greenhouse", slug: "transferwise", track: "traditional" },
  { name: "Personio", ats: "greenhouse", slug: "personio", track: "traditional" },
  { name: "Bolt", ats: "greenhouse", slug: "boltv2", track: "traditional" },
];

// Search terms for keyword-based boards. Broad on purpose: the AI scorer does the real filtering.
export const MOLEDAO_KEYWORDS = ["community", "marketing", "growth", "business development", "BD", "KOL", "customer service", "operation", "partnership", "社区", "市场", "商务"];
export const ADZUNA_QUERIES = ["marketing manager", "business development", "account manager", "customer success", "sales representative", "project manager", "data analyst", "software developer", "operations manager"];
export const REMOTIVE_CATEGORIES = ["marketing", "sales-business", "customer-support", "product", "project-management", "finance-legal", "hr", "data", "software-dev", "design"];
/** Adzuna countries to search (needs ADZUNA_APP_ID and ADZUNA_APP_KEY). Override with ADZUNA_COUNTRIES=ca,us,gb */
export const ADZUNA_COUNTRIES = (process.env.ADZUNA_COUNTRIES || "ca,us,gb").split(",").map((s) => s.trim()).filter(Boolean);
