# Which programs open which kind of ZIP password

S41, 30 December 2026. A ZIP can carry a password in two ways. **ZipCrypto** is the kind from 1990. **AES-256** is the kind WinZip added in 2003. The question: which of them open without installing anything?

**Marks.** Tried: done here, on this computer. Maker: the maker's own page says so. Others: somebody else published it, most of them makers of a rival program who name no test. Not known: no source that can be relied on, or sources that disagree.

## The table

| Program | ZipCrypto | AES-256 | Mark, source, date |
| --- | --- | --- | --- |
| Windows 10 Explorer, 22H2, build 19045.6466 | **Opens**, asks for the password, Arabic names right | **Does not open.** Shows the names, asks for no password, takes nothing out, "Interrupted Action" | Tried, 30 Dec 2026, with files of 7-Zip and of our own |
| Windows 11 Explorer, 24H2 and later | **Not known.** Microsoft: 24H2 "does not support operations on encrypted archive files". Two others say that ZipCrypto still opens | **Does not open** | Maker: [1], no date, read 30 Dec 2026. Others: [2] 22 Dec 2026, [3] 13 Oct 2026, both without a build number. 25H2: [4] 27 Dec 2026, which tried only a 7z |
| Windows 11 Explorer before 24H2 | Not known | Not known, probably not | No source names a build |
| macOS Archive Utility (what Finder uses) | **Opens** | **Not known.** Catalina does not. For Big Sur the maker of Keka said in 2020 that it does. Four other pages, three of them of 2026, say that it does not, and none names a version or a test | Others: [5] 1 Oct 2020; [6], [2], [8] of 2026, [7] without a date. Apple's guide says nothing about passwords: [9] |
| iOS and iPadOS Files | Opens, says one source | Does not open, say two | Others: [10] 26 Dec 2026, [11] 23 Oct 2026, both sellers of apps, no version. Apple says nothing: [12] 29 Oct 2026 |
| Android, Files by Google | **Not known.** An old thread of users says it opens no ZIP with a password | The same | Others: [13], text not readable for us. Google says nothing: [14] |
| Android, the plain Files app of the system | Should open neither: its code reads ZIPs with Apache Commons Compress, which has "no support for encryption" | The same | From the code and the library's page, not tried: [15], [16] 26 Jul 2025 |
| Samsung My Files | Opens ZIPs with a password since version 15.6.10.9. Which kind is not said | Not known | Others: [17] 3 Dec 2026 |
| 7-Zip 26.01 | **Opens** | **Opens** | Tried, 30 Dec 2026. Its help says to take ZipCrypto for "most of the ZIP archivers" |
| `tar` of Windows 10, typed in a command window | Opens | Opens | Tried. Nobody does this by hand |
| Python (`zipfile`, and `pyzipper` for AES) | Opens | Opens | Tried |
| WinRAR, WinZip, Keka, The Unarchiver | Opens | Opens | Others: [2], [6], [18] |

## What it means

- **AES-256 opens in no Windows Explorer.** Whoever gets such a ZIP on Windows needs 7-Zip or a like program. On a Mac nobody can say for sure, so the page says that a program such as Keka may be needed. On phones, an app.
- **ZipCrypto opens in Windows 10 and on a Mac by itself.** For Windows 11 the maker says no.
- **ZipCrypto is weak.** Whoever knows 12 bytes of a file in it can work out the key without the password ([19]). Every PDF, JPG and PNG begins with known bytes. So the page never calls it protection.
- No kind hides the names of the files, their sizes or their dates. The tool can hide the names since S42, with a ZIP inside the locked one: `docs/tools/zip.md`.
- **A password with other letters than A to Z does not open in 7-Zip**: tried with "ä" and with Arabic letters, both kinds, written as UTF-8. Programs do not agree on how such letters become a key. So the tool takes only the letters, digits and signs of an English keyboard.

## What the tool offers because of it

1. No password. The default.
2. A strong password (AES-256), with the line that Windows does not open it by itself.
3. A weak password (ZipCrypto), called weak, with the line that it can be cracked and is not for private files.

The title "with a password" is true for the second.

## What to try on real devices

`spike-files/zip/s41/` has one ZIP of each kind, with Arabic names. Four answers would close the gaps: a Mac with a current system, an iPhone, an Android phone with Files by Google, and Windows 11.

## How much an email can hold

| Mail | What its maker says | Source, date |
| --- | --- | --- |
| Gmail, personal | Attachments up to 25 MB. Larger ones become a link | [20], read 30 Dec 2026 |
| Google Workspace, receiving | "These values are the limit after encoding, which adds about a 37% increase" | [21], read 30 Dec 2026 |
| Outlook.com | 25 MB for an email, with "all text, inserted and attached files" | [22], read 30 Dec 2026 |
| iCloud Mail | 20 MB for a message, incoming and outgoing. More goes through Mail Drop | [23], 17 Mar 2025 |

Only Google says that the encoding counts, and by how much. For the others it is not said. So the size that a person chooses is that of the email, and the ZIP gets what is left after 37% more: 18.2 MB of 25, 14.5 of 20, 7.2 of 10. It then fits whichever way the limit is counted.

## Sources

1. https://support.microsoft.com/en-us/windows/zip-and-unzip-files-8d28fa72-f2f9-712f-67df-f80cf89fd4e5
2. https://obscuraos.com/windows-cannot-open-aes-zip
3. https://d1v1b.com/en/posts/create_password_protected_zip_on_mac
4. https://karuzip.com/en/cant-extract-zip-windows-11.html
5. https://github.com/aonez/Keka/issues/477
6. https://essexsoftware.com/password-protect-zip/mac/
7. https://github.com/OpenStruct/zipExplorer
8. https://finderlock.com/blog/how-to-password-protect-a-zip-file-on-mac-and-make-the-password-mean-something (11 Nov 2026, cites 5)
9. https://support.apple.com/guide/mac-help/zip-and-unzip-files-and-folders-on-mac-mchlp2528/mac
10. https://vaultaire.app/guides/password-protect-folder-iphone/
11. https://www.izip.com/blog/open-encrypted-zip-on-iphone
12. https://support.apple.com/en-us/102532
13. https://support.google.com/files/thread/289328944
14. https://support.google.com/files/answer/9048509
15. https://android.googlesource.com/platform/packages/apps/DocumentsUI/+/refs/heads/main/src/com/android/documentsui/archives/ReadableArchive.java
16. https://commons.apache.org/proper/commons-compress/limitations.html
17. https://hub.softmany.com/samsung-my-files-15-6-10-9/
18. https://wisechecker.com/force-aes-256-encryption-zip-files-windows-11/ (7 Jun 2026)
19. https://github.com/kimci86/bkcrack
20. https://support.google.com/mail/answer/6584
21. https://knowledge.workspace.google.com/admin/gmail/gmail-receiving-limits-in-google-workspace
22. https://support.microsoft.com/en-us/office/unable-to-attach-files-in-outlook-com-9e1f02c0-ac68-4e7b-b6fe-7a4075976e42
23. https://support.apple.com/en-us/102198

Also: Microsoft's community support said on 8 June 2024 that Explorer of Windows 10 opens ZipCrypto and not AES-256 (https://learn.microsoft.com/en-us/answers/a/7606468), as tried here.
