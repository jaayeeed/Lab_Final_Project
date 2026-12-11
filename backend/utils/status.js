// Used by Member 2 (F4 listing) and Member 3 (F5 voting).
// F4: status is computed on the server from the current time - never stored.
function electionStatus(election, candidateCount, now = new Date()) {
  const start = new Date(election.startAt);
  const end = new Date(election.endAt);
  if (now < start) return 'upcoming';
  // F3: an election needs at least 2 candidates before its start time.
  // If it started without them, it is treated as cancelled (no voting).
  if (typeof candidateCount === 'number' && candidateCount < 2) return 'cancelled';
  if (now >= end) return 'closed';
  return 'running';
}

module.exports = { electionStatus };
