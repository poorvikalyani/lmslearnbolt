export const routes = [
  { path: "#/home", label: "Home" },
  { path: "#/courses", label: "Courses" },
  { path: "#/registration", label: "Registration" },
  { path: "#/external-data", label: "External Data" },
  { path: "#/activity", label: "Activity" },
  { path: "#/contact", label: "Contact Us" },
];

export const supportEmail = "support@learnbolt.example";

export const courses = [
  {
    slug: "react-fundamentals",
    name: "React Fundamentals",
    category: "Development",
    price: 49,
    description: "Build interactive interfaces with reusable React components.",
    lessons: [
      "Components and props",
      "State and events",
      "Building an interactive page",
    ],
  },
  {
    slug: "building-rest-apis",
    name: "Building REST APIs with Node.js and Express",
    category: "Development",
    price: 59,
    description:
      "Design routes, validate requests, and build a maintainable API.",
    lessons: [
      "Introducing REST",
      "Routing with Express",
      "Validating API requests",
    ],
  },
  {
    slug: "sql-essentials",
    name: "SQL Essentials",
    category: "Data",
    price: 39,
    description:
      "Query relational data and answer practical business questions.",
    lessons: ["Selecting and filtering", "Joins", "Grouping and aggregation"],
  },
  {
    slug: "excel-for-data-analysis",
    name: "Excel for Data Analysis",
    category: "Data",
    price: 35,
    description:
      "Turn raw spreadsheets into reports using formulas and pivot tables.",
    lessons: [
      "Cleaning a worksheet",
      "Working with formulas",
      "Summarizing with pivot tables",
    ],
  },
  {
    slug: "project-management-basics",
    name: "Project Management Basics",
    category: "Business",
    price: 29,
    description: "Plan a project, manage risks, and communicate progress.",
    lessons: [
      "Defining project scope",
      "Planning milestones",
      "Tracking risks and progress",
    ],
  },
  {
    slug: "web-accessibility",
    name: "Introduction to Web Accessibility",
    category: "Design",
    price: 0,
    description:
      "Make websites easier to use with accessible markup and interactions.",
    lessons: [
      "Accessibility principles",
      "Semantic HTML",
      "Keyboard and focus testing",
    ],
  },
];

export function coursePrice(price) {
  return price === 0 ? "Free" : `$${price} USD`;
}
