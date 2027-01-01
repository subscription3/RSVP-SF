INFRACREDIT SEND-FORTH WEBSITE: SETTING IT UP

What you need: a web browser, a GitHub account and a Netlify account. Use accounts that
belong to InfraCredit, because whoever controls them controls the guest list.
Ask InfraCredit's IT team to help, especially with Part 3.

PART 1. PUT THE FILES ON GITHUB
 1. Unzip this package.
 2. On github.com choose New repository. Name it send-forth, choose Private, create it.
 3. Choose "uploading an existing file". Open the unzipped folder, select everything
    INSIDE it (netlify, public, netlify.toml, package.json and the rest) and drag it in.
    Choose Commit changes.

PART 2. PUT THE SITE ONLINE
 4. On app.netlify.com choose Add new project, then Import an existing project, then
    GitHub, then the send-forth repository. Change no settings. Choose Deploy.
 5. Do not use Netlify Drop (drag and drop) for this version. Netlify does not say
    that it supports the server part, which saves the replies.
 6. In the project settings you can change the name to get a clearer web address.

PART 3. DECIDE WHO CAN SEE THE GUEST LIST
 7. In the Netlify project open Identity and enable it.
 8. IMPORTANT. Go to Identity > Registration > Registration preferences > Configure and
    choose Invite only.
 9. Go to Identity > Users and invite each person by email.
10. For each person, open their name there, choose Edit settings, and type this in Roles:
        admin
    Without that exact word they can sign in but cannot see anything.
11. Each person opens the link in their email and chooses a password.
12. If someone was given the role after signing in, they should sign out and in again.
    To remove someone, delete them under Identity > Users.

THE STAFF PAGE
  Add /admin to the end of the website address. It is not linked from the public page.
  Guest list     Search, filter, print, or download for Excel.
  Tributes       Read each message and choose which ones go on the website.
  Achievements   Change the headline figures, the list of firsts and the source line.
  Programme      Change the order of events: times, wording, new items and their order.
  Pictures       Upload or change the landing picture, the Achievements background, the logo and
                 up to nine event photos.
                 Any size or shape works: each picture is fitted to its box, and you can
                 drag or zoom it before saving.
  Event details  Venue, address, reply-by date, contact and the picture caption.

TEST BEFORE INVITING ANYONE
  a. Send an RSVP and a tribute on the public page. Check that both appear in the staff page.
  b. Open /admin in a private browser window. It must ask you to sign in.
  c. Upload a picture and check that it appears on the public page.
  d. Delete the test reply and test tribute.

GOOD TO KNOW
  If the same name and email reply twice, the newest reply counts. Older ones are kept
  under "Earlier replies, since changed".
  Download the guest list every day or two as a backup, and again before the event.
  Anyone who can sign in to the Netlify account can also reach the stored replies.
  After the event, download what you need, then delete the Netlify project so that
  guests' details are not kept longer than necessary.
