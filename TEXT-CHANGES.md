# Portfolio copy review

## Restored design and AI/ML update

- The page title, search description and social preview now focus on machine learning and AI systems.
- The navbar order is About, Projects, Experience, Contact. About puts the updated student profile and skills on the back of the portrait.
- The hero links to the Reborn ranking result and the Reservation API concurrency test.
- Removed the degree, university and graduation date from the hero. The Education section retains those details.
- The animated stack adds cancellation prediction and Reborn before CareTrace. It includes the CareTrace dashboard, Reservation API study, hotel booking walkthrough and terminal game.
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

Reborn · 100 hits in the top 150
↘
Reservation API · 10 requests, 1 room, 1 booking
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

Python · scikit-learn · TypeScript

Training code & report

Can six booking details predict a cancellation? This experiment compares three models trained on 77,879 bookings from two hotels and tested on 27,741 later arrivals.

Gradient boosting caught 90.2% of cancellations, but only 46.6% of its alerts were correct. For bookings made within a week of arrival, it caught just 2 of 296 cancellations.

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

What if staff can only review a few bookings?

The original cutoff flagged 79.9% of stays. Choose how much of the test set to review, starting with the highest scores.

5%
10%
20%
50%

Reviewing 2,774 bookings

Reviewed bookings that canceled
52.2%
All cancellations caught
12.7%

Retrospective estimates on the same test set. Bookings tied at the cutoff share the remaining places equally.

Both hotels are from a historical dataset. Splitting by arrival date keeps later arrivals out of training, but it can’t guarantee every field was available when the guest booked.

Error analysis
API guide
Dataset paper
Reborn

Ensemble ranking · IIT Delhi INNOV8 4.0 · Top 40 finalist

View on GitHub

Which candidates should make a shortlist of 150? I compared three ensemble ranking methods and wrote decision logic for an autonomous agent in the final.

The best ranking had 100 hits in the top 150. Generating a list of 500 candidates took about 110 seconds.

Case study · What Hits@150 measures

Hits@150 counts how many relevant candidates appear in the first 150 positions. My best result was 100 hits.

A hit at rank 150 counts as much as one at rank 1. The score alone can’t show how well the first few results performed.

To compare the methods for a shorter shortlist, I’d also measure hits at 10 and 50. Only the best result at 150 is documented here.

My work in the final

I wrote decision logic for an autonomous agent in the live simulation. My modules normalized data, removed duplicates, checked for fraud, scored candidates and generated notes with a language model.

Results in my resume
Agent on GitHub
Quanta CareTrace

Backend · Team of 4 · SQLite · Gemini / Ollama

View on GitHub

A language model can miss a conflict or flag one that isn’t there. I built backend checks for prescription drafts, added clinician-only approval and made 20,000 synthetic patient records searchable.

In two synthetic cases, a rule blocked a conflicting draft and prevented a false model alert from changing another patient’s note.

Case study · How CareTrace checks AI drafts
Where the model’s authority ends

I worked on the backend in a team of four. I imported 20,000 synthetic patient records into SQLite, added paginated search and linked 50 cases to 50 distinct patients. Only the clinician role can approve a final note.

CareTrace uses separate model calls for drafting and verification through Gemini or Ollama. The verifier can flag a concern, but the backend checks it against the patient’s records. The rules still run when both providers are offline.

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
