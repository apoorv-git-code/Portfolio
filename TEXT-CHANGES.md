# Portfolio copy review

## Changes from the deployed version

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
