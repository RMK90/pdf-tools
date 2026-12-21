export interface LicencePolicy {
  allowed: readonly string[];
  allowedExceptions: readonly string[];
}

/**
 * Evaluates an SPDX licence expression against a policy.
 * Anything malformed, or not on the allow-list, is not allowed.
 *
 * Grammar, loosest binding first:
 *   or   = and { "OR" and }
 *   and  = term { "AND" term }
 *   term = "(" or ")" | licence [ "WITH" exception ]
 */
export function isLicenceAllowed(expression: string, policy: LicencePolicy): boolean {
  const tokens = expression.match(/[()]|[^\s()]+/g) ?? [];
  const allowed = new Set(policy.allowed.map((id) => id.toLowerCase()));
  const exceptions = new Set(policy.allowedExceptions.map((id) => id.toLowerCase()));
  let position = 0;

  const accept = (token: string): boolean => {
    if (tokens[position] !== token) return false;
    position += 1;
    return true;
  };

  const identifier = (): string => {
    const token = tokens[position];
    if (token === undefined || !/^[A-Za-z0-9.-]+\+?$/.test(token) || isOperator(token)) {
      throw new SyntaxError(`Expected an identifier in "${expression}"`);
    }
    position += 1;
    return token.toLowerCase();
  };

  // Both sides are always parsed, so a syntax error is never hidden by short-circuiting.
  const or = (): boolean => {
    let result = and();
    while (accept('OR')) result = and() || result;
    return result;
  };

  const and = (): boolean => {
    let result = term();
    while (accept('AND')) result = term() && result;
    return result;
  };

  const term = (): boolean => {
    if (accept('(')) {
      const result = or();
      if (!accept(')')) throw new SyntaxError(`Missing ")" in "${expression}"`);
      return result;
    }
    const licence = identifier().replace(/\+$/, '-or-later');
    const exception = accept('WITH') ? identifier() : undefined;
    return allowed.has(licence) && (exception === undefined || exceptions.has(exception));
  };

  try {
    const result = or();
    return result && position === tokens.length;
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
}

function isOperator(token: string): boolean {
  return token === 'OR' || token === 'AND' || token === 'WITH';
}
