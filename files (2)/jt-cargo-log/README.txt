J&T Cargo DC - PDA, Radio and High-Value Log
=============================================

HOW TO OPEN
Keep all files together in ONE folder and open index.html in your browser.
The "assets" folder must stay next to index.html (it holds logo.png).

FILES
index.html   Page layout: loading screen, login, main app
styles.css   All styling (sections: loading screen, login, print receipt)
app.js       App logic (sections: sign-in and session, loading screen, start-up)
config.json  Hub name, team leaders, staff names and sign-in users
assets/      logo.png

DEFAULT LOGIN
Username: admin    Password: jtcargo2026
Change it in Backup and Settings > Change Password.

ADDING USERS
Add an entry to "users" in config.json:
{ "username": "name", "name": "Display Name", "hash": "<sha256 of lowercase-username:password>" }
