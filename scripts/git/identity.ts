const NO_REPLY_SUFFIX = '@users.noreply.github.com';

/** Takes git idents ("Name <email> time zone") and returns the emails that must not be published. */
export function findBadEmails(idents: readonly string[]): string[] {
  const emails = idents.map((ident) => /<([^<>]*)>/.exec(ident)?.[1] ?? '');
  return [...new Set(emails.filter((email) => !email.endsWith(NO_REPLY_SUFFIX)))];
}
