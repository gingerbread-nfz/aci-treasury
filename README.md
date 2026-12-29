# ACI Treasury

An installable web app for recording all of the club's money, on a Windows laptop
and an Android phone. It works offline and syncs through your Google Drive.

## Important
- GitHub Pages on a free account needs a **public** repository. Upload only the
  app files. **Never upload response sheets, exports or backups** there: they
  contain people's names and phone numbers.
- The PIN locks the screen. It does not encrypt the data, so also lock your devices.

## Setup

### A. Put it on GitHub Pages (on the laptop)
1. Sign up or sign in at https://github.com.
2. Unzip `aci-treasury-stage4.zip`.
3. Top right: **+ > New repository**. Name it `aci-treasury`, choose **Public**,
   then **Create repository**.
4. Click **uploading an existing file**.
5. Open the unzipped `aci-treasury` folder. Select **everything inside it**
   (including the `css`, `js` and `icons` folders) and drag it into the page.
6. Click **Commit changes**. `index.html` must be at the top level of the repository,
   not inside another folder.
7. Go to **Settings > Pages**. Under "Build and deployment", set Source to
   **Deploy from a branch**, Branch **main**, folder **/ (root)**, then **Save**.
8. Wait 1 to 5 minutes and refresh. Your address appears at the top:
   `https://YOUR-USERNAME.github.io/aci-treasury/`

### B. Install on Windows
1. Open the address in Chrome or Edge.
2. Chrome: click the install icon at the right of the address bar
   (or **⋮ > Cast, save and share > Install page as app**).
   Edge: **… > Apps > Install this site as an app**.
3. Open **ACI Treasury** from the Start menu. You can pin it to the taskbar.

### C. Install on Android
1. Open the address in Chrome.
2. Tap **⋮ > Add to Home screen > Install** (or **Install app**).
3. Open it from the home screen.

### D. First run
Set a PIN, **write down the recovery code**, then enter the opening balances.
If you lose both the PIN and the recovery code, the app cannot be unlocked.

### E. Google Drive sync (once, about 10 minutes, on the laptop)
You need your app's address from section A. Use the Google account that should
hold the data. Google sometimes renames buttons slightly.

1. Open https://console.cloud.google.com and sign in. Accept the terms if asked.
2. Click the project list (top left) **> New project**. Name it `ACI Treasury`,
   **Create**, then make sure that project is selected.
3. In the top search bar type **Google Drive API**, open it, click **Enable**.
4. Search **Google Auth Platform** and open it. Click **Get started**:
   - App name: `ACI Treasury`. User support email: yours.
   - Audience: **External**.
   - Contact email: yours. Accept the policy and click **Create**.
5. **Data Access > Add or remove scopes**. In the box for adding scopes manually,
   paste `https://www.googleapis.com/auth/drive.appdata`, click **Add to table**,
   **Update**, then **Save**.
6. **Audience > Publish app > Confirm**. Status should read **In production**.
   (If left in Testing, permission expires after 7 days.)
7. **Clients > Create client**:
   - Application type: **Web application**. Name: `ACI Treasury web`.
   - **Authorized JavaScript origins > Add URI**: `https://YOUR-USERNAME.github.io`
     (lowercase, no `/aci-treasury`, no slash at the end). The app's Settings
     screen shows the exact value.
   - Leave redirect URIs empty. Click **Create**.
8. Copy the **Client ID** (ends in `.apps.googleusercontent.com`). You do not need
   the client secret. Send the Client ID to your phone too (it is not a password).

#### Connect the app
- **First device:** Settings > paste the Client ID > **Save client ID** > Close >
  tap **Sign in** under the tabs > choose your account > allow access.
- **Second device, new install:** set a PIN. On the opening balances screen, paste
  the Client ID and tap **Get my data from Google Drive**.
- **Second device, already set up:** do the same as the first device. If the opening
  balances differ, the app asks which to keep. Records from both are combined, so
  delete any you typed on both.

#### Good to know
- Google sign-in lasts about **one hour**. After that the app keeps saving on the
  device and shows **Sign in**; tap it to sync.
- Keep automatic date and time on. The newest change wins.
- Sync the other device before closing an event. A record added offline on one
  device still syncs into a book closed on the other.
- The data file is in a hidden app folder, so you will not see it in Drive.
  Do not delete the app's hidden data in Drive settings.

#### If something fails
- **origin_mismatch**: the origin in step 7 is not exactly right. Wait a few minutes after fixing it.
- **Access blocked**: check step 6.
- **Drive API has not been used / is disabled**: repeat step 3, wait a few minutes.
- **Google window blocked**: allow pop-ups for your app's address.

## Updating
Upload the changed files to the same repository (**Add file > Upload files**),
keeping the folders, and commit. Wait a few minutes, open the app while online,
close it, and open it again. Keep the same repository name and username: a
different address starts with empty data. An old `SETUP.md` can be deleted.

## Everyday use

### Money rules
- Methods: bKash, Nagad, Rocket, Bank, Cash. Cash is recorded as Cash, but its
  money counts in the bKash balance. The bKash card shows how much is cash.
- Total = bKash + Nagad + Rocket + Bank. It stays hidden until you tap it.
- Required: date, account name, amount, direction, method, and Trx ID unless Cash.
- **Pending** records are not counted anywhere.
- There is no transfer or charges feature.

### Records
- **+ Add** creates a record. **Book** chooses General or an open event.
- Tap a row for details, **Edit**, **Delete** or **Approve**.
- Deleted records go to **Trash** and can be restored.
- Search by Trx ID, name or number. **Filter** by date, method or direction.
- The app warns if a Trx ID is already used.

### Events
- **Events > + New event.** Each event shows total in, total out and net.
- **Close book** makes it read-only. **Reopen book** to change anything.
- An event can be deleted only if it never had a record.

### Import form responses
1. In Google Forms, open the responses sheet and download it as `.xlsx` or `.csv`.
2. Create an open event, then tap **Import** inside it (or in Settings).
3. Choose the file and sheet. Check which column goes to which field. The
   matching is remembered for next time.
4. If there is no amount column, enter the fee. If there is no date or method,
   choose them. Other missing values stay blank ("N/A" and "..." count as blank).
5. Check the preview, then import. Everything arrives as **Pending**, direction In.

**Repeats:** a response counts as a repeat if its Trx ID is already in the app
(including Trash) or earlier in the file, or the same response was imported
before. You can skip repeats (default) or import them flagged. A skipped row may
be someone's correction, so compare it with the imported one.

### Approve
Tap **Review and approve** in the event. Compare each payment with your bKash or
bank history first: the app cannot tell whether a typed Trx ID is real. Rows with
problems start unpicked. **Pick all** includes them, so read the warnings. Records
missing a required detail are never approved until you fill it in. To approve one
at a time, tap the record, then **Approve**.

### Export
**Export** (in an event or Settings): choose all records, General or one event,
and optionally a date range. **Download Excel**, or **Print or save as PDF** and
pick "Save as PDF" as the printer. Totals count approved records only.

### Backup and restore
- **Settings > Download full backup** saves every record, event, the trash and the
  opening balances to one file. Do it regularly and after each event, and keep
  the file somewhere private. It does not contain your PIN.
- **Restore** adds what is missing and applies anything newer. It never removes
  records, and it does not undo later edits or deletions.

### PIN
The app asks for the PIN when opened, and after more than a minute in the
background. **Forgot PIN?** uses the recovery code and keeps your data. Changing
the PIN (in Settings) gives a new code. If you lose both, the app cannot be
unlocked.

## For whoever maintains the code
Plain HTML, CSS and JavaScript with no build step and no libraries. Data is in
IndexedDB. `js/db.js` storage, `model.js` rules, `books.js` saving and closed
books, `merge.js` and `sync.js` Drive sync, `importRows.js` import rules,
`sw.js` offline cache. **Raise `VERSION` in `sw.js` whenever any file changes.**
