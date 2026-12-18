# Isle Warden releases

This is the public list of every Isle Warden file that is handed out: the version, the date, the file name, the size and the
SHA-256 hash (a fingerprint of the file: change one byte, and it is a different one). The files themselves are not here.

- [RELEASES.md](RELEASES.md): everything in one list, the newest at the end.
- [releases](releases): one page per release.

## Entries are only added

A release is posted here before its files are sent, or at the same time. An entry is never changed or removed afterwards. A file
name is listed once, with one hash: there is no second row and no second page for it. If something was wrong, a note in
[CORRECTIONS.md](CORRECTIONS.md) says so; the list itself keeps what was handed out. GitHub keeps every change in the
[history of the list](../../commits/main/RELEASES.md), and a check runs after every change: it turns red when an old entry was
changed or removed, or when a file name is listed twice or with two hashes. The ruleset of this repo (no force pushes, no deleting
the branch) is what keeps the old entries for good; the check is the alarm.

## Check a file before you install it

On Windows:

1. Open the folder with the file, click the address bar, type `powershell` and press Enter.
2. Type this with the name of your file, and press Enter:

   ```powershell
   (Get-FileHash -Algorithm SHA256 "Isle Warden Setup 1.2.3.exe").Hash
   ```

3. Compare the answer with the hash in the list for exactly that file name (it is listed once). Capital and small letters don't
   matter, everything else must be the same.

Or let Windows compare them (put the hash from the list between the second pair of quotes). It answers `True` or `False`:

```powershell
(Get-FileHash -Algorithm SHA256 "Isle Warden Setup 1.2.3.exe").Hash -eq "THE HASH FROM THE LIST"
```

**Not the same, or the file is not in the list?** Don't open it, and don't install it. Ask the person who sent it.

Every file also comes with a small `.sig` file, its digital signature; the list names it too. The app and the bot check it by themselves before an
update. This list is the second, separate check that you can do yourself.
