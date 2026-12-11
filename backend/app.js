// SHARED SKELETON - Express app. Backend logic here, pages and CSS come from ../frontend.
// Route files are mounted only if they exist, so the skeleton runs before members add theirs.
const fs = require('fs');
const path = require('path');
const express = require('express');
const session = require('express-session');
const currentUser = require('./middleware/currentUser');
const flash = require('./middleware/flash');

const FRONTEND = path.join(__dirname, '..', 'frontend');
const SESSION_MINUTES = Number(process.env.SESSION_MINUTES) || 20;
const TZ = process.env.DISPLAY_TZ || 'Asia/Dhaka';

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(FRONTEND, 'views'));
app.use(express.static(path.join(FRONTEND, 'public')));
app.locals.fmt = (d) => new Date(d).toLocaleString('en-GB', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' });

app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: SESSION_MINUTES * 60 * 1000 },
}));
app.use(flash);
app.use(currentUser);

app.get('/', (req, res) => {
  if (!req.user) return res.redirect('/login');
  res.redirect(req.user.role === 'admin' ? '/admin' : '/elections');
});

const ROUTES = [
  ['/', 'auth.routes'],              // Member 1 - F1
  ['/admin', 'admin.routes'],        // Member 2 - F3
  ['/elections', 'election.routes'], // Member 2 - F4
  ['/elections', 'vote.routes'],     // Member 3 - F5
  ['/my-votes', 'receipt.routes'],   // Member 3 - F6
];
for (const [mount, file] of ROUTES) {
  const full = path.join(__dirname, 'routes', `${file}.js`);
  if (fs.existsSync(full)) app.use(mount, require(full));
}

app.use((req, res) => res.status(404).render('error', { title: 'Not found', message: 'Page not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Error', message: err.message || 'Something went wrong.' });
});

module.exports = app;
