import { expect, test } from 'vitest';
import { findBadEmails } from './identity.ts';

const ident = (email: string) => `Some One <${email}> 1766300000 +0200`;

test.each(['someone@users.noreply.github.com', '123+someone@users.noreply.github.com'])(
  'accepts %s',
  (email) => {
    expect(findBadEmails([ident(email)])).toEqual([]);
  },
);

test.each([
  'someone@example.com',
  'someone@users.noreply.github.com.example.com',
  'someone@fakeusers.noreply.github.com',
  '',
])('rejects "%s"', (email) => {
  expect(findBadEmails([ident(email)])).toEqual([email]);
});

test('checks every identity and lists each bad address once', () => {
  expect(
    findBadEmails([
      ident('ok@users.noreply.github.com'),
      ident('bad@example.com'),
      ident('bad@example.com'),
    ]),
  ).toEqual(['bad@example.com']);
});

test('rejects text that has no email', () => {
  expect(findBadEmails(['garbage'])).toEqual(['']);
});
