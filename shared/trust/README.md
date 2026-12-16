# Trust Score

`trust-score.ts` works out each member's score, 0 to 100, from:

| Part | Weight | How it's measured |
|---|---|---|
| Reviews | 35 | Average stars, starting from a neutral 3.5 so one review can't swing it |
| Sessions | 25 | Completed sessions; grows fast at first, then levels off (about 63% at 8, 92% at 20) |
| Reliability | 15 | Completed sessions out of completed plus overdue ones never marked complete |
| Profile | 15 | Name, photo, headline, a short bio, city, verified email |
| Time here | 10 | Account age, up to six months |

Each report an admin upheld takes 10 off, up to 30. Suspended accounts score 0.

It's recalculated after a session is completed, after a review, after a profile edit, and when the dashboard loads.
Every change is saved in `trust_score_history`. Tune the weights in `TRUST_WEIGHTS`.
