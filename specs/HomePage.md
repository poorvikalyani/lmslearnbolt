# LMS Portal

## Home Page of the LMS Portal

- Home page should be based on REACT
- Create the REACT with `npx` Command
- Make the HomePage responsive.
- Make it a Single Page Application
- Add the Modules Like Home, Courses, Registration, Contact Us

## Using Axios to Fecth the Data
- **Add the navigation item.** On the LMS Home page, add **External Data** immediately after **Registration**. Selecting it should open the External Data section.
- **Fetch the user data.** When the section opens, use `axios.get()` to send a GET request to the [JSONPlaceholder users endpoint](https://jsonplaceholder.typicode.com/users). Use `response.data` to populate the table.
- **Display the results.** Render one row per user with the columns **Name**, **Username**, **Email**, **City**, and **Company**. Read City from `address.city` and Company from `company.name`. Match the table styling to the rest of the LMS portal.
- **Make the table responsive.** Use clear column headers and readable spacing. On narrow screens, let users scroll the table horizontally within its container so the rest of the page stays within the viewport.
- **Handle loading, empty results, and errors.** Show “Loading users…” while the request runs and “No users found” if the API returns an empty list. If the request fails, show “Unable to load users” and provide a **Retry** button.
- **Verify the feature.** Check the navigation order, confirm the table displays data from the API, and test the layout on desktop and mobile. Simulate a failed request to confirm the error message and retry behavior.

## Course

- In the **Course** section to the LMS Home page displaying three courses — **MEAN Stack**, **MERN Stack**, and **Full Stack**.
- Make **MEAN Stack** clickable. When selected, expand it to display its four subcourses — **MongoDB**, **Express.js**, **Angular**, and **Node.js**.
- Allow users to select **MEAN Stack** again to collapse its subcourse list.
- Use clear styling to distinguish the main courses from their subcourses, consistent with the LMS design.
- Ensure the section is responsive and that the expand/collapse control works with both mouse and keyboard.
- When a subcourse is selected, display the corresponding heading in the course content area.
MongoDB: Introduction to MongoDB

Express.js: Introduction to Express.js

Angular: Introduction to Angular

Node.js: Introduction to Node.js

- Update the content area whenever a different subcourse is selected, and visually highlight the selected subcourse.
  
- In the header of the HomePage, add a slider for the MEAN Stack course. The MEAN stack course should come as a bootstrap slider, there can be sliders for other courses as well on the header.
  
- Keep the layout consistent with the LMS design, responsive across screen sizes, and accessible using both mouse and keyboard.


## Dashboard — Admissions by Course and Location

- Add a **Dashboard** link to the LMS portal footer. Clicking it should open the dashboard.
- Fetch data from the **Registration** table in the LMS Portal schema. Count each registration record as one admission.
- Display two colorful bar charts using the existing course and location fields.
  - **Admissions by Course** — Compare admission counts for each course.
  - **Admissions by Location** — Compare admission counts for each location.
- Sort both charts from highest to lowest admission count. Include clear chart titles, axis labels, and admission counts on the bars.
- Above the charts, display **Total Admissions**, **Course with the Most Admissions**, and **Location with the Most Admissions**. Show all tied leaders when counts are equal.
- Use the latest registration data whenever the dashboard opens so new registrations appear in the comparisons.
- Make the dashboard responsive and consistent with the LMS portal design.
- Show a loading indicator while fetching data, an empty-state message when there are no registrations, and an error message with a **Retry** option if loading fails.
- Verify that chart counts and highlighted leaders match the registration table, and that the footer link opens the dashboard correctly.

