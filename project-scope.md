# LMS Project Scope

Source: [LMS Product Requirements Document](LMSPrd.pdf), v1.0 draft, pages 1-4. This document defines the first-release scope. Items marked as open decisions require confirmation; illustrative catalog data is not an approved launch catalog.

## Product Goal

Deliver a responsive Learning Management System (LMS) web application where learners can discover courses and prices, save courses for later, access assigned or enrolled learning, resume lessons across devices, track completion, and find support.

The primary journey is: **Courses → course details → save or obtain access → Activity → Start/Resume → Completed → Review**.

## Users and Responsibilities

| User | First-release capabilities or responsibilities |
| --- | --- |
| Visitor | Browse Courses, view course details and prices, and access Contact Us without signing in. |
| Signed-in learner | Manage a wishlist, enroll in free courses, access assigned or authorized courses, complete lessons, track activity, and edit a display name. |
| LMS operations | Supply course content, names, prices, and approved support details; grant access to paid or assigned courses. The operational grant mechanism remains to be defined; an administrator portal is deferred. |

## In-Scope Features

### Courses and Access

- **LMS-01 - Discover and save:** Show each course's name, price, category, and short description. Include a lesson outline on the detail page. Display consistent names and prices on catalog cards and detail pages.
- Allow signed-in learners to add or remove wishlist entries from the catalog and course details. Repeated saves create one entry. Learners may save courses they cannot yet access.
- **LMS-02 - Enroll and learn:** Allow signed-in learners to enroll in free courses. For paid courses, display instructions for requesting access through LMS support. Allow operations to grant paid or assigned access.
- Restrict lessons to authorized learners. Provide basic lesson delivery and the ability to mark required lessons complete.

### Activity

- **To Do:** List assigned and enrolled courses that are unstarted or in progress. Show completed required lessons out of the total, with Start or Resume. Resume opens the first incomplete lesson in course order.
- **Completed:** Move a course here once all required lessons are complete. Show its completion date and a Review action to reopen lessons.
- **Wishlist:** Show saved courses with current prices and a Remove action. Assignment or enrollment clears the wishlist entry and places the course in To Do.
- **LMS-03 - Persist activity:** Save lesson completion and wishlist changes to the learner's account. Retain progress after refresh and across devices. Give every Activity view an explanatory empty state linking to Courses.

### Profile and Support

- **LMS-04 - Profile:** Require sign-in. Show the learner's name and read-only account email. Permit display-name edits, reject blank names, and show confirmation or inline validation. Persist valid changes after refresh.
- **LMS-05 - Contact Us:** Make support information available from the main navigation before and after sign-in. Publish an approved email as selectable text and an actionable mail link; include any approved phone number and support hours.

## Technical Scope

- **Frontend:** React, with Courses, Activity, Profile, and Contact Us navigation. Activity and Profile require sign-in. Use consistent typography, spacing, buttons, and status styles.
- **Backend:** Node.js with Express. Provide APIs for the catalog, course access, lesson completion, wishlist, profile, and support details. Persist learner data and prices server-side.
- **Data:** Store users, courses, lessons, access grants, lesson completions, and wishlist entries. Select the persistent data store during technical design.
- **Access controls:** Enforce record ownership and course access on the server. Prevent one learner from reading or modifying another learner's records.
- **Duplicate prevention:** Repeated enrollments produce one record per learner and course; repeated lesson completions produce one record per learner and lesson. Completing a course moves it to Completed once.

## Out of Scope for the First Release

- Checkout and refunds.
- Certificates and quizzes.
- An administrator portal.

Paid-course support requests and operational access grants remain in scope despite checkout being deferred.

## Release Acceptance

The release must satisfy LMS-01 through LMS-05 above and the following checks:

| Area | Acceptance check |
| --- | --- |
| Catalog and wishlist | Visitors see matching prices in catalog and detail views. Saving twice creates one wishlist entry. |
| Enrollment and lessons | Free enrollment appears in Activity. Restricted lessons require access. Completing the final required lesson moves the course from To Do to Completed once. |
| Persistence | Progress survives refresh and use on a second device; valid profile changes survive refresh. |
| Profile and support | Blank display names are rejected; email is read-only. Signed-out visitors can find the approved support email and open their mail app. |
| Responsive UI | Verify every module at 360, 768, and 1440 CSS pixels. Keep navigation and actions usable and course names and prices visible without horizontal scrolling. |
| Accessibility | Verify keyboard navigation and actions, visible focus, meaningful form labels, readable contrast, and text labels alongside status colors. |
| Errors and privacy | Provide loading, empty, and recoverable error states. Failed saves preserve entered text and offer retry. Verify isolation between learner accounts. |

## Launch Dependencies and Open Decisions

Before launch, approve the catalog, currency and prices, learner sign-in method, paid-access process, and public support details. Select the data store during technical design. Define how operations supply content and grant access without an administrator portal.

The PRD's illustrative USD catalog contains React Fundamentals ($49), Building REST APIs with Node.js and Express ($59), SQL Essentials ($39), Excel for Data Analysis ($35), Project Management Basics ($29), and Introduction to Web Accessibility ($0). Confirm these before publishing.

The PRD does not specify a delivery schedule, hosting platform, or numerical performance and availability targets; these remain planning decisions.

## Launch Measurement

Track course starts as a share of learners granted access, and completions as a share of learners who start. Review the first 30 days after launch to establish a baseline. The PRD sets no numerical success targets.
