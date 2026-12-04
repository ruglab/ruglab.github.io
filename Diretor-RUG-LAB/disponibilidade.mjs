export function classifyAgentFailure(diagnostic) {
  if (/\b(?:usage_limit_reached|rate_limit_exceeded|rate_limit_error|insufficient_quota|credit_balance_exhausted)\b|(?:http|status|code|error|api error)[ :"]+429\b|(?:usage|rate|session|weekly|daily|five.hour|5.hour) limit (?:reached|exceeded)|(?:hit|reached|exceeded) (?:your |the )?(?:(?:usage|rate|session|weekly|daily|\d+.hour|token)[ -])?limit|out of (?:credits|extra usage)|not enough credits|limit reached\b|limite de uso/i.test(diagnostic)) {
    return 'limited';
  }
  if (/not logged in|unauthorized|authentication error|invalid[_ ]api[_ ]key|token[_ ]revoked|login required|please (?:run \/login|log in|sign in)|(?:http|status|code|error|api error)[ :"]+401\b/i.test(diagnostic)) return 'login';
  if (/ECONN(?:REFUSED|RESET)|ETIMEDOUT|ENETUNREACH|ENOTFOUND|error 10013|failed to connect|connection failed|network error|não respondeu em/i.test(diagnostic)) return 'offline';
  return 'error';
}
