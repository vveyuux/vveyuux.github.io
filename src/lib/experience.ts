export const linkedIn = 'https://www.linkedin.com/in/veerayuth-bussararungsee/';

export const experience = [
  {
    company: 'Gabriel & Lim Company Limited',
    shortName: 'Gabriel & Lim',
    title: 'Software Engineer',
    period: 'Jun 2026 – Present',
    mode: 'Hybrid',
    description:
      'I work with my team on the frontend and backend of web apps for clients. I also help with the infrastructure those apps run on.',
  },
  {
    company: 'GPM Global Company Limited',
    shortName: 'GPM Global',
    title: 'Software Engineer',
    period: 'Jun 2025 – May 2026',
    mode: 'Hybrid',
    description:
      'I worked on web pages in Next.js and backend services in .NET Core, Spring Boot and Go. We used Docker and Kubernetes to run the apps in the cloud.',
  },
  {
    company: 'Sirisoft Public Company Limited',
    shortName: 'Sirisoft',
    url: 'https://www.sirisoft.co.th/',
    title: 'Software Developer',
    period: 'Sep 2024 – May 2025',
    mode: 'On-site',
    description:
      'I built AngularJS websites and Flutter apps for clients including the Rubber Authority of Thailand. I tested them across browsers and devices.',
  },
  {
    company: 'SCB TechX',
    shortName: 'SCB TechX',
    url: 'https://scbtechx.io/th/home/',
    title: 'Student Internship',
    period: 'Jun 2023 – Jan 2024',
    mode: 'Hybrid',
    description:
      'I built two React apps for employees to log hours and request overtime. The time clock used Express, and the approval workflow ran on Ruby on Rails. Both stored records in PostgreSQL.',
  },
];

export const currentRole = experience[0];

export const about = [
  `I work at ${currentRole.shortName}. I like to tinker with small projects in my spare time. PushAs started as a way to keep my work and personal Git accounts separate.`,
  'I studied computer engineering at the University of the Thai Chamber of Commerce.',
];
