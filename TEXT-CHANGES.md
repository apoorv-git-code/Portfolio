# Portfolio copy review

## Restored design and AI/ML update

- The page title, search description and social preview now focus on machine learning and AI systems.
- The navbar order is About, Projects, Experience, Contact. About puts the updated student profile and skills on the back of the portrait.
- The hero now links to the cancellation model and spells out the Reborn ranking result. The Reservation API test remains in Projects.
- Removed the degree, university and graduation date from the hero. The Education section retains those details.
- The animated stack adds cancellation prediction and Reborn before CareTrace. It includes the CareTrace dashboard, Reservation API study, hotel booking walkthrough and terminal game.
- Hotel cancellation prediction now compares precision at a fixed review volume. The study adds XGBoost, calibration, subgroup cutoffs, a four-model capacity control, an inference diagram and local HTTP timings.
- Reborn separates the competition result from a synthetic benchmark with two baselines and two agent scorers. The study includes ranking errors, timings and reproduction instructions.
- CareTrace compares a local Llama run, deterministic rules and combined decisions on the same synthetic drafts. The study links to its runnable test suite and per-case results.
- The transcript below includes unchanged sections for context. All studies are expanded. Model scores and booking messages depend on the selected inputs.
- Alternate messages include “Below the risk threshold” and “Available. The first guest checks out on day 3, so the next guest can arrive that day and book night 3.” The calendar also shows “New stay” and “Booked”.

### Metadata

    <title>Apoorv Mishra — Machine learning & AI systems | UPES student</title>
    content="Apoorv Mishra, B.Tech CSE (AI/ML) student at UPES in Dehradun, graduating May 2029. Explore a cancellation model, ranking experiments and AI safety checks."
    <meta property="og:title" content="Apoorv Mishra — Machine learning & AI systems | UPES student" />
    <meta property="og:description" content="Try a hotel cancellation model, explore ranking results and see how CareTrace checks AI drafts. B.Tech CSE (AI/ML) at UPES, expected May 2029." />
    <meta property="og:image:alt" content="Apoorv Mishra — Machine learning & AI systems, UPES student" />

### Rendered page

```text
Machine learning & AI systems

Apoorv Mishra
Try my cancellation prediction model
↘
Reborn · 100 relevant candidates in the top 150
↘

Dehradun

View projects ↓
Resume
Get in touch
Scroll
ABOUT ME
Apoorv Mishra
Machine learning & AI systems
Flip for profile and skills ↻
About

I’m a B.Tech CSE (AI/ML) student at UPES in Dehradun, looking for a machine learning or AI systems internship. I’m interested in how models fail and how software can catch those mistakes before they reach users.

Skills
Languages Python, C
Frameworks Django REST Framework, Streamlit, OpenCV, YOLOv8, NumPy
Databases PostgreSQL, MongoDB (PyMongo, Atlas), SQLite
Tools Git, GitHub, Docker, Linux Shell
Concepts Concurrency and synchronization (threads, mutexes, database row locks), REST API design, idempotency, OOP, DSA
Flip back to photo ↻
Selected projects
Hotel cancellation prediction

Python · scikit-learn · XGBoost · TypeScript

Training code & report

Which bookings should staff review first? I trained models on 77,879 bookings from two hotels and tested them on 27,741 later arrivals.

Of the 10% of bookings ranked highest by XGBoost with market segment, 66.4% were canceled. The deployed model reached 52.2% at the same review volume. Both struggled with last-minute bookings.

Try the model & explore errors
Would the model flag this booking?
Reset

The model runs in your browser. Compare booking lead times or adjust any input to see the score change.

Same-day arrival
Book 180 days ahead
Raw model score
0.491
Flagged for cancellation risk
0
Threshold ≈ 0.280
1

Higher scores indicate greater cancellation risk. The score is uncalibrated.

Check this score via API ↗
Hotel type
City
Resort
Guest history
First visit
Returning
Days before arrival
180
Adults
2
Total nights
3
Weekend nights
1
How the models compare

The training set covers 77,879 arrivals through 2016. Each model’s cutoff maximized F1 on 12,706 arrivals from January to March 2017. These results use a separate April–August 2017 test set.

Test scores for predicting cancellations
Model	ROC AUC	Precision	Recall	F1
Prior baseline	0.500	41.2%	100.0%	0.584
Logistic regression	0.629	46.6%	86.4%	0.606
Gradient boosting	0.635	46.6%	90.2%	0.614

The baseline flags everyone, so it catches every cancellation. Boosting caught 434 more cancellations than logistic regression at the cost of 527 more false alarms.

Why the overall score hides a problem

Most cancellations came from guests who booked more than a week ahead. The model caught 92.6% of those cancellations, compared with just 0.68% for shorter lead times.

A second experiment with market segment

I reran the comparison on the same historical arrivals. Adding market segment to XGBoost raised ROC AUC from 0.629 to 0.687. At the overall cutoff it still missed all 296 cancellations booked within a week of arrival.

A separate cutoff chosen on short-lead validation bookings caught 161 of those cancellations and produced 990 false alarms. The demo still uses the original six inputs and gradient boosting.

What if staff can only review a few bookings?

The original cutoff flagged 79.9% of stays. Choose how much of the test set to review, starting with the highest scores.

5%
10%
20%
50%

Of 2,774 reviewed bookings, what share actually canceled?

Logistic regression
53.7%
Gradient boosting
52.2%
XGBoost
51.3%
XGBoost + segment
66.4%

The deployed model caught 12.7% of all cancellations at this capacity. XGBoost with market segment caught 16.1%.

Retrospective estimates on the same test set. Bookings tied at the cutoff share the remaining places equally.

Recalibrating the expanded model on validation data barely changed its Brier score, from 0.2214 to 0.2207. Lower scores mean less squared error.

Both hotels are from a historical dataset. Splitting by arrival date keeps later arrivals out of training, but it can’t guarantee every field was available when the guest booked.

How the model reaches the browser
Train in Python
Fit 60 trees and choose a cutoff on validation data.
Verify the export
Compare all 27,741 JavaScript scores with scikit-learn in CI.
Run the same scorer twice
Score locally in the browser and check the result through the Vercel API.

On my machine, 95% of requests finished within 205.3 ms across 30 fresh Node processes and 2.0 ms across 300 repeat requests. I recorded 0 errors. These local HTTP timings exclude Vercel and internet latency.

Latency and input drift
Reproduce the comparison
Error analysis
API guide
Dataset paper
Reborn

Ensemble ranking · IIT Delhi INNOV8 4.0 · Top 40 finalist

View on GitHub

Which candidates should make a shortlist of 150? I compared three ensemble ranking methods and wrote decision logic for an autonomous agent in the final.

The best ranking had 100 hits in the top 150. Generating a list of 500 candidates took about 110 seconds.

Case study · Ranking benchmarks

Hits@150 counts how many relevant candidates appear in the first 150 positions. My best competition result was 100 hits. The original labels and three ensemble runs aren’t in the public repository.

My work in the final

I wrote decision logic for an autonomous agent in the live simulation. My modules normalized data, removed duplicates, checked for fraud, scored candidates and generated notes with a language model.

Separate test · Synthetic profiles

I ran the final agent’s two scorers and two simple baselines on 500 simulated profiles. A hidden work sample defined relevance. 157 profiles scored at least 75. These scores can’t be compared with the competition result.

Hits by shortlist length and median time per pool in milliseconds
Hits	@10	@50	@150	ms
Skill count	8	37	96	0.039
Assessment	8	42	101	0.04
Reborn listing	5	29	72	110.757
Reborn profile	6	36	87	150.848

Median local time for one pool over 7 warm runs. Excludes network and model calls.

Assessment alone beat the profile scorer by 14 hits at 150. The simulation links assessments to work samples but assigns experience independently. The agent requires two years of experience, so a high-scoring profile with one year landed at rank 270. At rank 5, another profile passed the checks but scored only 72 on the sample.

What counts as relevant?

I repeated the test on 20 more synthetic pools. When a hit also required minimum skills, experience and assessment scores, the profile scorer averaged 100.35 hits against 83.75 for assessment alone. Filtering by those minimums before sorting by assessment did best, averaging 104 hits.

Reproduce the test
Results in my resume
Agent on GitHub
Quanta CareTrace

Backend · Team of 4 · SQLite · Gemini / Ollama

View on GitHub

A language model can miss a conflict or flag one that isn’t there. I built backend checks for prescription drafts, added clinician-only approval and made 20,000 synthetic patient records searchable.

On 16 synthetic drafts, Llama alone missed 2 revisions and raised 4 false alerts. Adding backend checks reduced those counts to 1 and 2. Rules alone made the fewest errors.

Case study · How CareTrace checks AI drafts
Where the model’s authority ends

I worked on the backend in a team of four. I imported 20,000 synthetic patient records into SQLite, added paginated search and linked 50 cases to 50 distinct patients. Only the clinician role can approve a final note.

CareTrace uses separate model calls for drafting and verification through Gemini or Ollama. The verifier can flag a concern, but the backend checks it against the patient’s records. The rules still run when both providers are offline.

What broke when I tested the verifier

I labelled 8 of 16 synthetic drafts for revision. I compared the local model’s verdict with the rules alone and the combined decision. The median local CPU request took 6.17 seconds.

Verifier errors on the same synthetic drafts
Verifier	Misses	False alerts
Llama 3.2 3B	2	4
Rules alone	1	1
Llama + rules	1	2

The rules alone made the fewest errors here. Adding Llama introduced a false alert on a draft that already documented a block. All three approaches missed a paraphrased order and flagged a sentence that explicitly negated it.

I also simulated five provider conditions, including both providers timing out. All 16 cases retrieved only their own evidence. A separate check blocked all 11 expected candidates. None were issued. These software tests don’t establish clinical safety.

Reproduce the evaluation
Per-case results

Local demo with synthetic records and external AI providers disabled.

Illustrated acceptance tests · Synthetic data only
Lab conflict
False model alert
Input
For a different synthetic patient, the verifier model incorrectly flags the same conflict.
Rule check
The backend checks that patient’s evidence. It finds no support for the model’s warning.
Outcome
The system skips the Lisinopril correction, keeping the first patient’s details out of the second patient’s note.
How I made decisions traceable

I added 14 deterministic checks and an audit log for each step. CareTrace streams updates through Server-Sent Events and saves both drafts so reviewers can inspect what changed.

Workflow details
Acceptance tests
Reservation API

Django REST Framework · PostgreSQL · Docker

View on GitHub

Two workers can book the same room if they check availability at the same time. I locked the room row inside a database transaction and added idempotency keys so retries replay the original booking.

In a test with 10 simultaneous requests for one room, exactly one booking succeeded. Removing the row lock let 3–4 bookings through.

Reservation API · Concurrency demo
Why I moved the lock into the database

In my earlier hotel app, a Python lock protected threads in one process. Two separate workers could still check the same room before either saved a booking. I needed a lock both workers would respect.

How a booking reaches PostgreSQL
Clients
POST /api/bookings/
Django REST Framework
Start a transaction
PostgreSQL
SELECT … FOR UPDATE

Each worker locks the room row before checking for overlapping dates. The first worker saves the booking and commits. The next worker then sees the overlap and returns 409 Conflict. Requests for other rooms can proceed independently.

Can two guests book the same room?
Reset

Browser simulation · No live API calls. Ten guests request room 101 for January 10–12, 2027, each with a different key.

Room row lock
With lock
Without lock
Run 10 requests
#1
Ready
#2
Ready
#3
Ready
#4
Ready
#5
Ready
#6
Ready
#7
Ready
#8
Ready
#9
Ready
#10
Ready

Workers check availability one at a time for this room.

How I verified the fix

The PostgreSQL test sends 10 parallel requests and asserts that exactly one succeeds. Removing the lock produced 3–4 bookings in the documented experiment. SQLite skips this test because it lacks row locks.

Concurrency test
Retry tests
PostgreSQL test runs
Run with Docker
Hotel & Amenity Management

Team of 2 · Python · Streamlit · MongoDB

View on GitHub
Open HotelOS · Sign-in required
Preview sign-in screen

We built HotelOS to manage rooms, amenities and bookings together. A unique MongoDB index prevents two reservations from claiming the same room on the same night.

The demo covers 8 hotels and 29 rooms. A guest can check in on the previous guest’s checkout day.

Try a booking without signing in
When can the next guest check in?

Local example only. No reservation is sent to HotelOS.

A guest checks in on day 1 and leaves on day 3. Try a one-night stay in the same room.

Choose the next arrival
Day 2
Day 3
Night 1
Booked
Night 2
Overlap
Night 3
Free

Blocked. Both stays include night 2. A unique MongoDB index prevents two bookings for the same hotel, room and night.

Terminal Air Hockey

C · POSIX threads

View on GitHub

Waiting for keyboard input can freeze a terminal game. I split input, game logic and rendering across three threads and protected shared state with a mutex.

The physics loop runs about 15 times per second, even while the game waits for input.

Experience
CodeAlpha · AI Intern

Jun–Jul 2026 · Remote

Internship projects

I built a live object detection dashboard with Python, OpenCV, YOLOv8 and ByteTrack. It displays current and cumulative unique object counts and records the tracked video as MP4.

I also built a translation tool using deep_translator.

UPES ACM Student Chapter

Technical Core Member · Aug 2026–Present

I contribute to software projects, help organize technical events and mentor peers in C and data structures.

Education
University of Petroleum and Energy Studies

B.Tech CSE (AI/ML) · Expected May 2029

CGPA 8.1/10

Coursework includes Data Structures & Algorithms, OOP, DBMS, Operating Systems and Systems Programming.

Achievements
Top 40 finalist

IIT Delhi INNOV8 4.0

Reborn ranking case study ↑
231 LeetCode problems solved

Including dynamic programming, trees and graphs.

Contact
apoorvmishra2007@gmail.com
Resume
GitHub
LinkedIn
```

---

## Earlier backend version (historical)

### Previous changes

- Replaced “Backend & Systems Engineer · AI/ML” and Chandigarh with the student title and Dehradun. Added UPES, the expected graduation date and the Reservation API test. Replaced the slider and its completion and error messages with “View projects ↓”.
- Moved Projects ahead of About in the navbar and page. Removed LOG_01 through LOG_04, Profile, Missions, Deployment, Transmit, Core focus, the flip instructions and the numbered stack labels.
- Replaced Selected work with Selected projects. Added Reservation API and Quanta CareTrace. Replaced Distributed Hotel Management System and Real-Time Concurrent Air Hockey Game Engine with the names and descriptions below. Each GitHub link has the accessible name “View [project title] on GitHub”.
- Replaced the graduate and high-load systems bio and ungrouped badges. The portrait now has the alt text “Apoorv Mishra”.
- Replaced Software Engineering Intern and the automation and Git bullets. Moved the object detection and neural translation cards to CodeAlpha, removing unsupported optimization, transformer and batch processing claims. Added ACM, Education and Achievements.
- Replaced “Let’s build something reliable” and the broad availability paragraph with Contact. Removed Instagram, the crowd description and its credit. Email opens the default mail app. The footer still reads “Built by Apoorv Mishra · [current year]”.
- Rewrote README.md with setup, checks and actual source paths.

## Metadata

- Title, Open Graph title and image alt text — Apoorv Mishra — Backend developer, CS (AI/ML) student
- Description — Apoorv Mishra — Backend developer, CS (AI/ML) student at UPES in Dehradun. Expected May 2029.
- Open Graph description — B.Tech CSE (AI/ML) at UPES in Dehradun. Expected May 2029.
- Added /og.png and changed Twitter card to summary_large_image.

## Sources

[Resume](public/Apoorv_Mishra_Resume.pdf) · [Reservation API](https://github.com/apoorv-git-code/reservation-api#readme) · [Quanta CareTrace](https://github.com/apoorv-git-code/Quanta-CareTrace#readme) · [Hotel](https://github.com/apoorv-git-code/Hotel-and-Amenity-management-system#readme) · [Air Hockey](https://github.com/apoorv-git-code/Air-Hockey-Project-in-C-#readme) · [CodeAlpha](https://github.com/apoorv-git-code/codealpha_tasks#readme)

The deep_translator library name comes from your explicit correction. The project results are documented outcomes, not fresh benchmark runs.

## Full revised main page copy


Backend developer, CS (AI/ML) student

Apoorv Mishra

B.Tech CSE (AI/ML) · UPES · Expected May 2029

Reservation API test · 10 concurrent requests, 1 booking

Dehradun

View projects ↓
Resume
Get in touch
Scroll
Selected projects
Reservation API

Django REST Framework · PostgreSQL · Docker

View on GitHub

Two workers can book the same room if they check availability at the same time. I locked the room row inside a database transaction and added idempotency keys so retries replay the original booking.

In a test with 10 simultaneous requests for one room, exactly one booking succeeded. Removing the row lock let 3–4 bookings through.

Quanta CareTrace

Backend · Team of 4 · Python · SQLite

View on GitHub

A draft prescription can conflict with a patient’s lab results. I built backend checks that flag unsafe drafts and restrict approval to clinicians.

In the synthetic follow-up case, the system blocked a Lisinopril draft when the patient’s potassium exceeded the guideline threshold.

Hotel & Amenity Management

Team of 2 · Python · Streamlit · MongoDB

View on GitHub

Hotel staff need to manage rooms, amenities and bookings together. We built a Streamlit app backed by MongoDB and used Python locks to protect reservations.

The locks prevent competing threads in one process from booking the same room twice.

Terminal Air Hockey

C · POSIX threads

View on GitHub

Waiting for keyboard input can freeze a terminal game. I split input, game logic and rendering across three threads and protected shared state with a mutex.

The physics loop runs about 15 times per second, even while the game waits for input.

About

I’m a B.Tech CSE (AI/ML) student at UPES in Dehradun. My backend projects explore how to keep data consistent when requests arrive together.

Skills
Languages
Python, C
Frameworks
Django REST Framework, Streamlit, OpenCV, YOLOv8, NumPy
Databases
PostgreSQL, MongoDB (PyMongo, Atlas), SQLite
Tools
Git, GitHub, Docker, Linux Shell
Concepts
Concurrency and synchronization (threads, mutexes, database row locks), REST API design, idempotency, OOP, DSA
Experience
CodeAlpha · AI Intern

Jun–Jul 2026 · Remote

Internship projects

I built a live object detection dashboard with Python, OpenCV, YOLOv8 and ByteTrack. It displays current and cumulative unique object counts and records the tracked video as MP4.

I also built a translation tool using deep_translator.

UPES ACM Student Chapter

Technical Core Member · Aug 2026–Present

I contribute to software projects, help organize technical events and mentor peers in C and data structures.

Education
University of Petroleum and Energy Studies

B.Tech CSE (AI/ML) · Expected May 2029

CGPA 8.1/10

Coursework includes Data Structures & Algorithms, OOP, DBMS, Operating Systems and Systems Programming.

Achievements
Top 40 finalist

IIT Delhi INNOV8 4.0

231 LeetCode problems solved

Including dynamic programming, trees and graphs.

Contact
apoorvmishra2007@gmail.com
Resume
GitHub
LinkedIn

## Reservation API case study and hotel preview

Added “Open HotelOS · Sign-in required”, “Preview sign-in screen” and the alt text “HotelOS login form with an option to create an account”.

The following case study copy includes the diagram, controls and simulation states. Repeated labels appear once.

```text
Case study & interactive demo
Why I moved the lock into the database
In my earlier hotel app, a Python lock protected threads in one process. Two separate workers could still check the same room before either saved a booking. I needed a lock both workers would respect.
How a booking reaches PostgreSQL
Clients
POST /api/bookings/
Django REST Framework
Start a transaction
PostgreSQL
SELECT … FOR UPDATE
Each worker locks the room row before checking for overlapping dates. The first worker saves the booking and commits. The next worker then sees the overlap and returns 409 Conflict. Requests for other rooms can proceed independently.
Can two guests book the same room?
Reset
Browser simulation · No live API calls. Ten guests request room 101 for January 10–12, 2027, each with a different key.
Room row lock
With lock
Without lock
Run 10 requests
#1
Ready
#2
#3
#4
#5
#6
#7
#8
#9
#10
Workers check availability one at a time for this room.
How I verified the fix
The PostgreSQL test sends 10 parallel requests and asserts that exactly one succeeds. Removing the lock produced 3–4 bookings in the documented experiment. SQLite skips this test because it lacks row locks.
Concurrency test
Retry tests
Run with Docker
Booked
409
1 booking · 9 conflicts. The other nine requests saw the confirmed stay.
What if the first guest loses the response?
Reuse the first request’s Idempotency-Key with the original dates or change the checkout date.
Retry unchanged
Change checkout to Jan 13
200 · The same key and body return the original booking. One booking remains.
422 · The same key cannot be reused for a different stay. The original booking remains.
Reads before first write
3
4
In this example, 3 workers read the room as available before any of them writes.
3 bookings · 7 conflicts. 2 extra bookings slipped through. The exact count depends on timing.
In this example, 4 workers read the room as available before any of them writes.
4 bookings · 6 conflicts. 3 extra bookings slipped through. The exact count depends on timing.
```
