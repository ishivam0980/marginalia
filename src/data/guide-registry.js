function toSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const RAW_GUIDES = [
  { number: 1, title: "JavaScript Core", group: "JS and Frontend" },
  { number: 2, title: "TypeScript", group: "JS and Frontend" },
  { number: 3, title: "HTML CSS DOM and Browser Fundamentals", group: "JS and Frontend" },
  { number: 4, title: "React", group: "JS and Frontend" },
  { number: 5, title: "Next.js and Rendering Strategies", group: "JS and Frontend" },
  { number: 6, title: "Frontend Testing and State Management", group: "JS and Frontend" },
  { number: 7, title: "Web Performance and Frontend Security", group: "JS and Frontend" },
  { number: 8, title: "Accessibility", group: "JS and Frontend" },
  { number: 9, title: "Build Tools and Frontend Tooling", group: "JS and Frontend" },
  { number: 10, title: "Node.js Express and Backend Engineering", group: "Backend and Data" },
  { number: 11, title: "API Design Authentication and Web Security", group: "Backend and Data" },
  { number: 12, title: "SQL and PostgreSQL", group: "Backend and Data" },
  { number: 13, title: "MongoDB and Mongoose", group: "Backend and Data" },
  {
    number: 14,
    title: "Microservices Messaging and Distributed Systems Basics",
    group: "Backend and Data",
  },
  { number: 15, title: "Git and GitHub", group: "DevOps, Cloud and Tools" },
  { number: 16, title: "Docker Cloud Basics and CI/CD", group: "DevOps, Cloud and Tools" },
  { number: 17, title: "AWS for Developers", group: "DevOps, Cloud and Tools" },
  { number: 18, title: "Linux and Shell for Developers", group: "DevOps, Cloud and Tools" },
  { number: 19, title: "Object-Oriented Programming", group: "Core CS and System Design" },
  { number: 20, title: "Operating Systems", group: "Core CS and System Design" },
  { number: 21, title: "Computer Networks", group: "Core CS and System Design" },
  { number: 22, title: "DBMS Theory", group: "Core CS and System Design" },
  { number: 23, title: "System Design (HLD)", group: "Core CS and System Design" },
  { number: 24, title: "Low-Level Design", group: "Core CS and System Design" },
  { number: 25, title: "AI LLMs and Generative AI for Developers", group: "Modern and Practice" },
  { number: 26, title: "Machine Coding Round", group: "Modern and Practice" },
  { number: 27, title: "Software Engineering Practices", group: "Modern and Practice" },
  { number: 28, title: "Behavioral and HR Round", group: "Behavioral" },
  { number: 29, title: "Amazon Leadership Principles", group: "Behavioral" },
];

export const GUIDE_REGISTRY = RAW_GUIDES.map((g) => ({
  number: g.number,
  slug: toSlug(g.title),
  title: g.title,
  group: g.group,
}));
