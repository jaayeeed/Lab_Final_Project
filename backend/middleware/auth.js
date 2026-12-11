// MEMBER 1 - F2: route protection
function requireLogin(req, res, next) {
  if (req.user) return next();
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  return res.redirect('/login'); // logged-out user opening any voting page
}

function requireAdmin(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).render('error', { title: 'Forbidden', message: 'Admin pages are not available to voters.' });
    }
    next();
  });
}

function requireVoter(req, res, next) {
  requireLogin(req, res, () => {
    if (req.user.role !== 'voter') {
      return res.status(403).render('error', { title: 'Forbidden', message: 'Only voters can cast votes.' });
    }
    next();
  });
}

module.exports = { requireLogin, requireAdmin, requireVoter };
