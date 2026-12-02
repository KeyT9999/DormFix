# Problem Statement – DormFix Team

> One page maximum. Due end of Session 1 (M0). Commit as `docs/problem-statement.md`.

## Team
| Name | Student ID | Starting role |
|------|-----------|---------------|
| Trần Kim Thắng | DE180020 | Tech lead |
| Võ Đình Hoàng | DE190218 | Product/Spec owner |
| Đặng Văn Công Danh | DE180814 | QA/Test lead |
| Phan Thanh Tài | DE190491 | Security & DevOps lead |

> *4-person team: Reviewer duties (PR review standards & review report) are shared across all members. Roles rotate at Session 6.*

## 1. Who is the user?
Undergraduate students (especially first- and second-year residents) living in university dormitories (e.g., FPT University Dormitory blocks A–H), together with dorm maintenance staff who handle daily room repair tickets.

## 2. What is their pain?
Today, when a dorm air conditioner leaks, a desk lamp breaks, or room Wi-Fi drops, students report issues via crowded Zalo/Facebook groups or paper logbooks at the dorm front desk. Messages get buried within hours, duplicate reports are filed by roommates for the same problem, and students have zero visibility into whether staff saw the report or when a technician will arrive. In informal checks with dorm students, recurring issues (broken fans, clogged drains, faulty outlets) often wait 3–7 days with no status update.

## 3. Proposed solution
**DormFix** is a lightweight web application that lets dorm residents submit structured maintenance requests (room number, category, priority, and description) in under 30 seconds and track each ticket from *Open* → *In Progress* → *Resolved*. Dorm staff can triage incoming requests, update statuses, and leave resolution notes in one place instead of digging through chat threads, while an AI triage assistant suggests category and urgency from the issue description.

## 4. Why now / why us?
All team members have lived in or visited student dorms and experienced slow, untracked maintenance reporting firsthand. The core workflow (structured request CRUD, role-based access, status tracking, and AI triage) is realistic to deliver end-to-end in 7–9 weeks with a React + Express + Prisma stack, and can easily expand into an EXE101 startup pilot for private student housing and mini-apartments.

## 5. First guess at the main user flow
1. Student opens DormFix and signs in (or uses the request board in M1 before auth is added).
2. Student submits a new maintenance request with title, room number, category, priority, and description.
3. The request appears on the board with status *Open*; the student can edit details or cancel/delete their own open request.
4. Dorm staff reviews open requests, updates status to *In Progress* or *Resolved*, and posts a repair note.
5. Student checks the request list to see real-time progress without messaging the front desk repeatedly.

## 6. Risks and open questions
- **Dorm staff adoption:** Will dorm technicians actually check a web dashboard instead of Zalo? We need a mobile-friendly view (375 px) and fast status toggles.
- **Spam / duplicate tickets:** Multiple roommates might submit the same broken AC. Showing existing open requests per room can reduce duplicates.
- **Scope creep:** Photo uploads, real-time chat, and repair billing would blow past our 7-week budget — we will explicitly exclude them from MVP.
