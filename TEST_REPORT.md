# Test Report - OnlyStacks

All test cases are manually tested and executed in the docker environment

## Test Environment

- **OS**: Windows 11
- **Browser**: Chrome (should work on any browser)
- **Run command on startup**: `docker-compose up --build`
- **App URL**: http://localhost
- **API URL**: http://localhost:8080

**NOTE**: once the run command is entered on the root directory of the project, you must wait for the Container db1 to read "healthy" before launching the project on http://localhost

---

## Seed Accounts Used

| Username | Password  | Role          |
|----------|-----------|---------------|
| Admin    | Admin123  | Administrator |
| alice    | Password1 | User          |
| bob      | Password1 | User          |

---

# Test Cases
---
## User Access:

### Test Case 1: User Registration
**Steps:**
1. Navigate to http://localhost/register
2. Fill in: First Name = Test, Last Name = User, Username = testuser, Email = test@test.com, Password = Password1
3. Click **Create Account**

**Expected:** Success message shown, redirected to /login after 1.5 seconds
**Result:** Pass

### Test Case 2: User Registration (Duplicate username or email)
**Steps:**
1. Navigate to /register
2. Enter username = alice (already exists in seed data)
3. Click **Create Account**

**Expected:** Error message "Username or email already taken"
**Result:** Pass

### Test Case 3: User Login
**Steps:**
1. Navigate to /login
2. Enter Username = alice, Password = Password1
3. Click **Sign In**

**Expected:** Redirected to /channels, navbar shows Channels, Search, Account, Sign Out
**Result:** Pass

### Test Case 4: User Login with wrong credentials
**Steps:**
1. Navigate to /login
2. Enter Username = alice, Password = wrongpassword
3. Click **Sign In**

**Expected:** Error message "Invalid credentials"
**Result:** Pass

### Test Case 5: Posting on a Channel
**Steps:**
1. Sign in as alice
2. Open channel #javascript
3. Click **+ New Post**
4. Enter title = Test Post, body = This is a test body
5. Click **Submit Post**

**Expected:** Post appears in the channel list
**Result:** Pass

### Test Case 6: Replying on a Post
**Steps:**
1. Sign in as alice
2. Open a post by clicking its title
3. Click **+ Add Reply**
4. Enter reply body = Hello
5. Click **Post Reply**

**Expected:** Reply appears below the post, reply count on the post increments by 1
**Result:** Pass

### Test Case 7: Creating Channels
**Steps:**
1. Sign in as alice
2. Navigate to /channels → click **+ New Channel**
3. Enter name = react-help, description = React questions
4. Click **Create Channel**

**Expected:** Redirected to /channels, new channel #react-help appears in list
**Result:** Pass

### Test Case 8: Posting on a Channel with a screenshot/picture
**Steps:**
1. Sign in as alice
2. Open channel #react-help
3. Click **+ New Post**
4. Enter title = Look at this cute girl, body = What the title says
5. Attach a valid .png screenshot
6. Click **Submit Post**

**Expected:** Post appears in the channel list, image visible when post is expanded
**Result:** Pass

### Test Case 9: Upload Invalid file type
**Steps:**
1. Sign in as alice
2. Open channel #react-help
3. Click **+ New Post**
4. Enter title = Im gonna break this channel, body = I WILL ATTACH A PDF
5. Attach a non-image file
6. Click **Submit Post**

**Expected:** File rejected — error message "Only PNG, JPEG, WebP allowed", Post will be posted without any attachments
**Result:** Pass

### Test Case 10: New data from session persists/saved even after signout or on refresh
**Steps:**
1. Sign out
2. Open localhost:8080/channels/4/posts or localhost:8080/posts/2/replies
3. Click **Pretty print**
4. Find the post or the replies created from previous tests

**Expected:** Posts and replies created persisted after session (not after database reset)
**Result:** Pass

### Test Case 11: Users can see posts when signed out but can't interact until sign in
**Steps:**
1. Sign out
2. Open localhost/channels/2

**Expected:** Create Channel is replaced by "Sign in to post" and voting will issue a "Please sign in to vote" message. Users can, however open posts.
**Result:** Pass

**NOTE:** By design, users cannot see channels or posts without signing in. They can however bypass this by having a link to the channel. However, like specified in this test, they cannot interact with anything except for opening the posts in the channel.

---

## Admin Access:

### Test Case 12: Admin Login
**Steps:**
1. Navigate to /login
2. Enter Username = Admin, Password = Admin123
3. Click **Sign In**

**Expected:** Redirected to /channels, navbar includes Admin link
**Result:** Pass

### Test Case 13.1: Admin Delete a Post
1. Sign in as Admin → /admin → Posts tab
2. Click **Remove** on any post
3. Click **Delete** in the confirmation dialog

**Expected:** Post removed from the table, no longer visible in the channel
**Result:** Pass

### Test Case 13.2: Admin Delete a Reply
**Steps:**
1. Sign in as Admin → /admin → Replies tab
2. Click **Remove** on any reply
3. Click **Delete** in the confirmation dialog

**Expected:** Reply removed from the table, no longer visible in its parent post thread
**Result:** Pass

### Test Case 13.3: Admin Delete a Channel
**Steps:**
1. Sign in as Admin → /admin → Channels tab
2. Click **Remove** on a channel
3. Confirm in the dialog

**Expected:** Channel removed from the list and no longer accessible
**Result:** Pass

### Test Case 13.4: Admin Delete a User
**Steps:**
1. Sign in as Admin → /admin → Users tab
2. Click **Remove** on testuser (from test case 1)
3. Click **Delete** in the confirmation dialog

**Expected:** testuser removed from the users table
**Result:** Pass

---

## Threaded/Nested Replies and Voting

### Test Case 14: Reply to a reply in a post 
**Steps:**
1. Sign in as alice
2. Expand a post that already has at least one reply
3. Click **↩ Reply** on an existing reply
4. Enter body = This is a nested reply
5. Click **Post Reply**

**Expected:** Reply appears indented under the parent reply (threaded/nested view)
**Result:** Pass

### Test Case 15: Voting (Upvote and Downvote)
**Steps:**
1. Sign in as alice
2. Expand a post
3. Click **▲** (upvote) or **▼** (downvote) on the post

**Expected:** Score increases or decreases by 1, upvote/downvote button highlights blue
**Result:** Pass

### Test Case 16: Undoing Vote
**Steps:**
1. Sign in as alice
2. Upvote a post (TC-14)
3. Click **▲** again on the same post

**Expected:** Vote removed, score returns to original value, button unhighlights
**Result:** Pass

---

## Search

### Test Case 17: Keyword Search
**Steps:**
1. Sign in
2. Navigate to /search
3. Select **Keyword Search** tab
4. Enter query = cute girl
5. Click **Search**

**Expected:** Results include posts/replies containing "cute girl", each with a "View post →" link
**Result:** Pass

### Test Case 18: Search by Author
**Steps:**
1. Sign in → Search → **By Author** tab
2. Enter username = alice
3. Click **Search**

**Expected:** All posts and replies authored by alice are returned
**Result:** Pass

### Test Case 19: Most Active Users
**Steps:**
1. Sign in → Search → **Most Active Users** tab
2. Click **Search**

**Expected:** Table of users sorted by post count descending, counts displayed
**Result:** Pass

### Test Case 20: Least Active Users
**Steps:**
1. Sign in → Search → **Least Active Users** tab
2. Click **Search**

**Expected:** Table of users sorted by post count ascending, counts displayed
**Result:** Pass

### Test Case 21: Top Rated Posts
**Steps:**
1. Sign in → Search → **Top Rated Posts** tab
2. Click **Search**

**Expected:** Posts listed in descending order by net vote score, score shown on each result
**Result:** Pass

### Test Case 22: Least Rated posts
**Steps:**
1. Sign in → Search → **Lowest Rated Posts** tab
2. Click **Search**

**Expected:** Posts listed in ascending order by net vote score, score shown on each result
**Result:** Pass

### Test Case 23: View Post Link
**Steps:**
1. Perform a keyword search (TC-17)
2. Click **View post →** on any result

**Expected:** Navigated to the correct channel page, the matching post is automatically expanded and scrolled into view
**Result:** Pass

### Test Case 24: Searched replies linked to Parent Post
**Steps:**
1. Sign in → Search → Keyword Search
2. Search for text that appears in a reply body
3. Find a result with type = reply
4. Click **View post containing this reply →**

**Expected:** Navigated to the channel, the parent post of that reply is opened and visible
**Result:** Pass