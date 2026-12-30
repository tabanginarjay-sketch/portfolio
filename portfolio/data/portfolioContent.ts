// data/portfolioContent.ts
// Complete preserved content for Ar-jay Tabangin's Interactive Portfolio (zero invented facts or stats)

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  category: 'WEB' | 'PWA';
  type: string;
  role: string;
  description: string;
  highlights: string[];
  tags: string[];
  image: string;
  link: string;
  github: string;
  caseStudyUrl: string;
  status: string;
}

export interface PortfolioCertificate {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialId: string;
  badge: string;
  verifyUrl?: string;
  pdfUrl?: string;
  description: string;
  skills: string[];
  image: string;
}

export interface PortfolioService {
  num: string;
  title: string;
  subtitle: string;
  description: string;
  capabilities: string[];
}

export interface SkillCategory {
  id: string;
  title: string;
  description: string;
  accent: 'blue' | 'violet' | 'cyan' | 'indigo' | 'fuchsia';
  skills: string[];
}

export const PORTFOLIO_SERVICES: PortfolioService[] = [
  {
    num: '01',
    title: 'Full-Stack Web & Mobile Engineering',
    subtitle: 'Web Apps, PWAs & Android Builds',
    description:
      'Architecting and deploying responsive full-stack platforms, delivery systems, and Progressive Web Apps using Next.js, React, TypeScript, Python FastAPI, Capacitor Android, and PostgreSQL.',
    capabilities: ['Next.js & React', 'Python FastAPI', 'PostgreSQL & REST APIs', 'Capacitor Android & PWA'],
  },
  {
    num: '02',
    title: 'UI/UX Design & Prototyping',
    subtitle: 'User-Centered Interfaces & Design Systems',
    description:
      'Designing intuitive user journeys, interactive Figma prototypes, and scalable dark/light design systems focused on clarity, responsiveness, and accessibility.',
    capabilities: ['Figma Wireframing', 'Design Systems', 'Responsive Mobile UX', 'Accessibility (a11y)'],
  },
  {
    num: '03',
    title: 'Photo & Video Editing',
    subtitle: 'Commercial Retouching & Media Post-Production',
    description:
      'Delivering studio-grade product retouching, before-and-after restoration showcases, color grading, and polished promotional video edits for digital storefronts and brands.',
    capabilities: ['Product Retouching', 'Photoshop', 'Premiere Pro & CapCut', 'Color Grading'],
  },
  {
    num: '04',
    title: 'Technical & Client Support',
    subtitle: 'Corporate-Grade Communication & Operations',
    description:
      'Combining front-line corporate support experience from Teleperformance and Concentrix with engineering discipline to deliver clear documentation, troubleshooting, and reliable client handoffs.',
    capabilities: ['Client Communication', 'Technical Troubleshooting', 'CRM Workflows', 'Quality Compliance'],
  },
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'proj-3',
    slug: 'jhes-cafe',
    title: "Jhe's Cafe' - Coffee & Delivery Platform",
    category: 'WEB',
    type: 'Specialty Cafe E-Commerce & Delivery Platform',
    role: 'Lead Full-Stack Developer',
    description:
      'A specialty coffee ordering, delivery dispatch, and loyalty platform featuring an Interactive Barista Bar, configurable delivery zones, COD verification, and a role-protected Driver Portal.',
    highlights: [
      'Interactive Barista Bar with live pricing, persistent cart & loyalty',
      'Full Delivery System: Admin Dispatch, COD workflow & Driver Portal',
      'Google OAuth 2.0, Google Maps & Python FastAPI server validation',
    ],
    tags: [
      'Next.js 16',
      'Python 3.12',
      'FastAPI',
      'Google OAuth',
      'Google Maps',
      'TypeScript',
      'Airtable API',
    ],
    image: '/images/projects/jhes-cafe.png',
    link: 'https://jhescafe.vercel.app/',
    github: 'https://github.com/tabanginarjay-sketch/jhes-cafe',
    caseStudyUrl: '/projects/jhes-cafe',
    status: 'Live on Vercel',
  },
  {
    id: 'proj-5',
    slug: 'eduscholar-mobile',
    title: 'EduScholar Student Mobile App',
    category: 'PWA',
    type: 'GovTech Student Scholarship Mobile App & PWA',
    role: 'Lead Mobile & Full-Stack Developer',
    description:
      'A Government-Tech student scholarship mobile application featuring an 8-stage animated budget-to-payout tracker, Document Vault camera scanner, Digital Scholar ID QR verification, and real-time PostgreSQL & Express 5 backend sync.',
    highlights: [
      '8-stage scholarship tracker, grant counter & personalized Action Center',
      'Digital Scholar ID with QR scan login, biometric/MPIN lock & profile photo upload',
      'Document Vault PDF scanner, real-time notifications & signed Android APK release',
    ],
    tags: [
      'React 19',
      'Vite',
      'Capacitor Android',
      'Tailwind CSS',
      'Express 5',
      'PostgreSQL',
      'PWA',
    ],
    image: '/images/projects/eduscholar-mobile.png',
    link: 'https://eduscholar-mobile.vercel.app/',
    github: 'https://github.com/tabanginarjay-sketch/EduScholar-Student-APK',
    caseStudyUrl: '/projects/eduscholar-mobile',
    status: 'Live on Vercel',
  },
  {
    id: 'proj-2',
    slug: 'kusina',
    title: 'Kusina Ordering App',
    category: 'WEB',
    type: 'Restaurant Food Ordering & Menu App',
    role: 'Full-Stack Web Developer',
    description:
      'A streamlined restaurant digital menu, dynamic item builder, real-time checkout cart, and customer dispatch system developed for Anna Quintos Lagmay.',
    highlights: [
      'Interactive food menu with instant category switching',
      'Dynamic cart calculation with Stripe Checkout integration',
      'Real-time customer order tracking & dispatch session status',
    ],
    tags: ['Laravel', 'Vite', 'Tailwind CSS', 'Stripe Checkout', 'REST API', 'Render Cloud'],
    image: '/images/projects/kusina.png',
    link: 'https://kusina-ordering-app.onrender.com/',
    github: '#',
    caseStudyUrl: '/projects/kusina',
    status: 'Live on Render',
  },
  {
    id: 'proj-4',
    slug: 'sole-surgeon',
    title: 'Sole Surgeon Atelier & Worker PWA',
    category: 'PWA',
    type: 'E-Commerce Atelier & Worker Progressive Web App',
    role: 'PWA Architect & Full-Stack Developer',
    description:
      'A precision footwear restoration atelier e-commerce booking portal and offline-first shop floor PWA with sequential stage progression, barcode intake, and live Airtable data synchronizations.',
    highlights: [
      'Hardware-accelerated touch Before/After comparison slider',
      'Offline-first Service Worker cache for shop floor technicians',
      'Multi-stage restoration tracking & Airtable synchronization',
    ],
    tags: ['Next.js 15', 'PWA Manifest', 'Service Worker', 'TypeScript', 'Tailwind v4', 'Airtable API'],
    image: '/images/projects/sole-surgeon.png',
    link: 'https://sole-surgeon-pwa.vercel.app/',
    github: '#',
    caseStudyUrl: '/projects/sole-surgeon',
    status: 'Production PWA',
  },
  {
    id: 'proj-1',
    slug: 'eduscholar',
    title: 'EduScholar - Scholarship System',
    category: 'WEB',
    type: 'Full-Stack Student Scholarship Management Platform',
    role: 'Lead Full-Stack Developer & Database Architect',
    description:
      'A comprehensive cloud scholarship application, document verification, grant tracking, and automated qualification evaluation portal deployed live on Vercel with PostgreSQL for Bestlink College of the Philippines.',
    highlights: [
      'Automated GPA & income qualification evaluation algorithm',
      'PostgreSQL normalized schema with reviewer audit trail',
      'Multi-document upload & verification workflows',
    ],
    tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Vercel', 'Auth'],
    image: '/images/projects/eduscholar.png',
    link: 'https://eduscholar-app.vercel.app/',
    github: '#',
    caseStudyUrl: '/projects/eduscholar',
    status: 'Live on Vercel',
  },
];

export const PORTFOLIO_CERTIFICATES: PortfolioCertificate[] = [
  {
    id: 'cert-appkademiya-netops',
    title: 'NetOps Certified Engineer (NTO-101)',
    issuer: 'Appkademiya Cybersecurity Certification',
    date: 'December 21, 2026',
    credentialId: 'CERT-NETOPS-CERTIFIED-ENGINEER-NTO101-20261221-0F370E1A3AA9',
    badge: 'Appkademiya • Digitally Verified',
    verifyUrl:
      'https://appkademiya.online/verify/CERT-NETOPS-CERTIFIED-ENGINEER-NTO101-20261221-0F370E1A3AA9',
    description:
      'Digitally verified Certificate of Achievement from Appkademiya Cybersecurity Certification for completing the NetOps Certified Engineer (NTO-101) certification module, authorized by Founder Rommel Jay Gadil (CISSP, ISO 27001 Lead Auditor).',
    skills: ['Network Operations', 'NetOps', 'Cybersecurity', 'Network Engineering'],
    image: '/certificates/appkademiya_netops_nto101.jpg?v=wm2',
  },
  {
    id: 'cert-simp',
    title: 'Digital Transformation in Information Management Associate Course (International Online OJT)',
    issuer: 'Singapore Institute of Multidisciplinary Professions (SIMP)',
    date: 'October 2, 2026',
    credentialId: 'SIMP-VIP-DTIMA-202601039',
    badge: 'Singapore • International OJT',
    description:
      'Official international virtual internship / offshore online OJT completion credential issued by the Singapore Institute of Multidisciplinary Professions (ACRA Reg. No. 202700791R), conducted from July 24 to September 25, 2026 under Honorary President Benjamin Tindall.',
    skills: ['Digital Transformation', 'Information Management', 'International OJT', 'Enterprise Systems'],
    image: '/certificates/simp_digital_transformation.jpg?v=wm2',
  },
  {
    id: 'cert-1',
    title: 'Introduction to Cybersecurity',
    issuer: 'Cisco Networking Academy',
    date: 'October 29, 2026',
    credentialId: 'CISCO-COURSE-COMPLETION',
    badge: 'Cisco Verified',
    description:
      'Official student-level course completion credential covering foundational cybersecurity principles, threat detection, online defense strategies, vulnerability mitigation, and organizational network safety.',
    skills: ['Cybersecurity', 'Threat Analysis', 'Network Defense', 'Incident Mitigation'],
    image: '/certificates/cisco_cybersecurity.jpg?v=wm2',
  },
  {
    id: 'cert-dict-blockchain',
    title: 'Blockchain for Government Transparency',
    issuer: 'Department of Information and Communications Technology (DICT) – MIMAROPA, Occidental Mindoro',
    date: 'December 1, 2026',
    credentialId: 'DICT-MIMAROPA-BLOCKCHAIN-2026',
    badge: 'DICT MIMAROPA (4 Hours)',
    description:
      'Official Certificate of Participation awarded for successfully completing the four (4)-hour webinar on Blockchain for Government Transparency, conducted by DICT MIMAROPA, Occidental Mindoro via Zoom under Regional Director Emmy Lou V. Delfin.',
    skills: ['Blockchain', 'GovTech', 'Public Sector Transparency', 'Distributed Ledger'],
    image: '/certificates/dict_blockchain_transparency.jpg?v=wm2',
  },
  {
    id: 'cert-2',
    title: 'Global Knowledge Standards, Practices and Technologies for Cybersecurity Function, Governance and Management',
    issuer: 'Department of Information and Communications Technology (DICT) Region VIII',
    date: 'October 30, 2026',
    credentialId: 'ILCDB_R8_GKSPATFCFGAM_2026_196',
    badge: 'DICT Regional Office 8 (16 Hours)',
    description:
      'Official 16-hour credential awarded by the DICT ICT Academy covering international cybersecurity governance, risk management frameworks, and enterprise IT defense conducted in Tacloban City.',
    skills: ['Cybersecurity Governance', 'IT Management', 'Security Standards', 'Risk Management'],
    image: '/certificates/dict_cybersecurity.jpg?v=wm2',
  },
  {
    id: 'cert-3',
    title: 'Fundamentals of AI-Driven Development',
    issuer: 'AI Dev PH Discord Community',
    date: 'October 29, 2026',
    credentialId: 'MWA-9V75-3SVS',
    badge: 'All 4 AI Dev Courses Completed',
    verifyUrl: 'https://course.marwieang.com/verify/MWA-9V75-3SVS',
    description:
      'Comprehensive completion credential for mastering AI-driven development workflows, prompt engineering, AI coding assistants, and modern software paradigms taught by Mar Wie Ang.',
    skills: ['AI-Driven Development', 'Prompt Engineering', 'Full Stack AI', 'Modern Workflows'],
    image: '/certificates/aidev_fundamentals.jpg?v=wm2',
  },
  {
    id: 'cert-4',
    title: 'Career Seminar: Marketing ME Live',
    issuer: 'Jobs180.com & Bestlink College of the Philippines (BCP)',
    date: 'October 7, 2026',
    credentialId: 'BCP-JOBS180-QC',
    badge: 'Career Seminar Attendance',
    description:
      'Official Certificate of Attendance for participating in the career seminar Marketing ME Live at Bestlink College of the Philippines, Quezon City, presented by Managing Director Kim Chua.',
    skills: ['Personal Branding', 'Professional Communication', 'Career Positioning', 'Client Relations'],
    image: '/certificates/bcp_marketing_me.jpg?v=wm2',
  },
  {
    id: 'cert-5',
    title: 'Introduction to Laravel Webinar',
    issuer: 'Bestlink College of the Philippines — BSIT Department',
    date: 'October 1, 2026',
    credentialId: 'BCP-BSIT-LARAVEL-2026',
    badge: 'BCP BSIT Webinar',
    description:
      'Certificate of Appreciation for active participation in the academic webinar "Introduction to Laravel" covering modern PHP web application fundamentals, led by Resource Speaker Dr. Enrico P. Chavez (TUP – Manila).',
    skills: ['Laravel', 'PHP', 'Web Applications', 'Backend Fundamentals'],
    image: '/certificates/bcp_laravel_webinar.jpg?v=wm2',
  },
  {
    id: 'cert-6',
    title: '3rd Year Program Specific Research Seminar 2025',
    issuer: 'Bestlink College of the Philippines — Center for Research and Development',
    date: 'August 3, 2025',
    credentialId: 'RS05661',
    badge: 'Research Seminar',
    description:
      'Official Certificate of Attendance for actively participating in the 3rd Year Program Specific Research Seminar 2025 themed "Starting the Research Journey: Building the Foundation for Academic and Social Impact".',
    skills: ['IT Research', 'Research Methodology', 'Academic Writing', 'Capstone Readiness'],
    image: '/certificates/bcp_research_seminar.jpg?v=wm2',
  },
  {
    id: 'cert-7',
    title: 'Health Care CCT Graduate — Communication & Culture Training',
    issuer: 'Concentrix & Anthem Pay By Phone Member Services',
    date: 'November 15, 2019',
    credentialId: 'CNX-ANTHEM-CCT-2019',
    badge: 'Concentrix • Anthem',
    description:
      'Official graduation certificate from Concentrix & Anthem Pay By Phone Member Services for completing Health Care Communication & Culture Training (CCT) and earning endorsement to Product Specific Training.',
    skills: ['Healthcare Support', 'Client Communication', 'Cultural Alignment', 'Customer Service'],
    image: '/certificates/concentrix_anthem_cct.jpg?v=wm2',
  },
];

export const WORK_EXPERIENCE = [
  {
    id: 'exp-1',
    role: 'Freelance Web Developer & Creative Editor',
    subtitle: 'Full-Stack Development, UI/UX & Media Post-Production',
    company: 'Self-Employed / Freelance',
    period: '2021 – Present',
    current: true,
    description:
      'Engineered responsive full-stack web applications, delivery & dispatch systems, and e-commerce platforms using Next.js, React, TypeScript, Python (FastAPI), Google OAuth 2.0, Airtable, and Tailwind CSS. Built custom digital storefronts and PWA tools, delivered bespoke UI/UX wireframes in Figma, and provided professional multimedia photo/video editing with disciplined client communication.',
    highlights: [
      'Full-Stack Web Dev',
      'Next.js & TypeScript',
      'Python & FastAPI',
      'Google OAuth & APIs',
      'UI/UX Prototyping',
      'Photo & Video Editing',
    ],
  },
  {
    id: 'exp-2',
    role: 'Customer Service Representative',
    subtitle: 'Customer Advisor II / Corporate Support',
    company: 'Teleperformance',
    period: '2020 – 2021',
    current: false,
    description:
      'Provided professional customer service and technical guidance by assisting corporate clients with inquiries, account management, and issue escalation. Maintained high satisfaction scores through clear technical communication, timely issue resolution, and dependable multi-tasking.',
    highlights: [
      'Corporate Client Support',
      'Account Resolution',
      'Technical Troubleshooting',
      'Cross-Team Escalation',
    ],
  },
  {
    id: 'exp-3',
    role: 'Customer Service Representative',
    subtitle: 'Customer Care & E-Commerce Technical Support',
    company: 'Concentrix',
    period: '2019 – 2020',
    current: false,
    description:
      'Delivered customer service and front-line technical support for high-volume consumer accounts. Managed CRM tickets, handled transaction inquiries, resolved e-commerce account issues, and adhered strictly to data privacy and service quality standards.',
    highlights: [
      'Technical Support',
      'E-Commerce Operations',
      'CRM Ticket Management',
      'Quality Compliance',
    ],
  },
];

export const EDUCATION_HISTORY = [
  {
    id: 'edu-1',
    school: 'Bestlink College of the Philippines',
    program: 'Bachelor of Science in Information Technology (BSIT)',
    period: '2026 – Present',
    status: 'Current',
    details: 'Quezon City • Focused on full-stack web systems, UI/UX engineering, and IT solutions.',
  },
  {
    id: 'edu-2',
    school: 'University of Northern Philippines',
    program: 'Bachelor of Science in Architecture',
    period: 'Last Attended 2021',
    status: 'College',
    details: 'Developed strong fundamentals in visual composition, drafting, and spatial design thinking.',
  },
  {
    id: 'edu-3',
    school: 'Belen National High School',
    program: 'General Academic Strand (GAS)',
    period: 'Completed in 2017',
    status: 'Secondary',
    details: 'Senior High School academic foundation across communication, technology, and humanities.',
  },
];

export const ACHIEVEMENTS = [
  {
    id: 'ach-1',
    title: 'Top Performers Award',
    year: 'Excellence Recognition',
    description:
      'Recognized for consistently exceeding performance benchmarks, strong client satisfaction, and dependable delivery.',
  },
  {
    id: 'ach-2',
    title: 'Best Graphic Designer',
    year: '2022',
    description:
      'Awarded for delivering standout visual design craftsmanship, creative direction, and high-quality media outputs.',
  },
  {
    id: 'ach-3',
    title: 'Client & Creative Commendations',
    year: 'Ongoing',
    description:
      'Consistently received positive feedback and recognition from managers and clients for high-quality creative outputs and timely execution.',
  },
];

export const EDIT_CATEGORIES = ['All', 'Sneaker Cleaning', 'Sneaker Restoration', 'Leather Care'];

export const EDIT_SAMPLES = [
  {
    id: 'edit-1',
    title: 'Canvas Deep Clean & Mud Extraction',
    subject: "Canvas Low-Top 'Natural Tan'",
    category: 'Sneaker Cleaning',
    beforeImage: '/images/edits/clean-before.jpg',
    afterImage: '/images/edits/clean-after.jpg',
    editNotes:
      'Dried mud splatters and dark stains across the canvas upper, grimy laces, and soiled rubber sole restored to studio-fresh clarity with clean white foxing and bright highlights.',
    techniques: ['Stain Cleanup', 'Color Balance', 'White Brightening'],
  },
  {
    id: 'edit-2',
    title: 'Complete Canvas Fiber Revival & Sole Brightening',
    subject: "Heritage Canvas Low-Top 'Tonal Tan'",
    category: 'Sneaker Restoration',
    beforeImage: '/images/edits/restore-before.jpg',
    afterImage: '/images/edits/restore-after.jpg',
    editNotes:
      'Deep ground-in dirt, heavy road soil splatters across the canvas weave, stained laces, and scuffed foxing revived to a crisp factory-clean finish.',
    techniques: ['Texture Revival', 'Tone Matching', 'Edge Cleanup'],
  },
  {
    id: 'edit-4',
    title: 'Artisan Hand-Buffed Wax Polish & Scuff Buffing',
    subject: 'Handcrafted Calfskin Leather Oxford Cap-Toes',
    category: 'Leather Care',
    beforeImage: '/images/edits/leather-before.jpg',
    afterImage: '/images/edits/leather-after.jpg',
    editNotes:
      'Dry, parched calfskin leather with abrasive toe-cap scratches transformed with rich tonal conditioning, pigment blending, and specular mirror shine.',
    techniques: ['Leather Retouch', 'Scuff Removal', 'Specular Gloss'],
  },
  {
    id: 'edit-6',
    title: 'Intensive Outsole Grooving & Gravel De-Pebbling',
    subject: 'All-Terrain Rubber Tread Trainer',
    category: 'Sneaker Cleaning',
    beforeImage: '/images/edits/sole-tread-before.jpg',
    afterImage: '/images/edits/sole-tread-after.jpg',
    editNotes:
      'Heavily caked dried mud and gravel pebbles lodged across the rubber traction grooves cleanly removed while restoring natural gum-sole depth and sharpness.',
    techniques: ['Macro Cleanup', 'Contrast Clarity', 'Color Restore'],
  },
  {
    id: 'edit-7',
    title: 'Express Sidewall Brightening & Scuff Reduction',
    subject: 'Minimalist Low-Top Calfskin Court',
    category: 'Sneaker Cleaning',
    beforeImage: '/images/edits/essential-clean-before.jpg',
    afterImage: '/images/edits/essential-clean-after.jpg',
    editNotes:
      'Daily street scuff streaks along the white rubber foxing and dusty leather upper cleaned into a crisp, e-commerce-ready commercial showcase shot.',
    techniques: ['Product Retouch', 'Scuff Removal', 'Studio Grade'],
  },
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'frontend',
    title: 'Frontend Development',
    description:
      'Building accessible, high-performance web applications using modern component-driven architectures and strict TypeScript typing.',
    accent: 'blue',
    skills: [
      'React',
      'Next.js 15/16',
      'TypeScript',
      'JavaScript (ES6+)',
      'Tailwind CSS',
      'HTML5 / Semantic Web',
      'CSS3 / Flexbox / Grid',
      'Progressive Web Apps (PWA)',
    ],
  },
  {
    id: 'backend',
    title: 'Backend, Python & API Integrations',
    description:
      'Designing secure RESTful endpoints, OAuth 2.0 identity flows, role-based access control (RBAC), server-side validation, and webhook verification.',
    accent: 'violet',
    skills: [
      'Python 3.12',
      'FastAPI',
      'Pydantic v2',
      'Google OAuth 2.0 / Identity API',
      'Google Maps Integration',
      'Facebook Graph API OAuth',
      'JWT & HttpOnly Sessions',
      'Role-Based Access Control (RBAC)',
      'REST APIs & Webhooks',
      'Next.js Route Handlers',
      'Node.js',
      'Laravel / PHP',
      'Argon2 / Scrypt Auth',
    ],
  },
  {
    id: 'database',
    title: 'Database Management',
    description:
      'Structuring relational schemas, automated data queries, state persistence, and cloud synchronization.',
    accent: 'cyan',
    skills: [
      'PostgreSQL',
      'Airtable Relational API',
      'SQL Queries',
      'Schema Normalization',
      'LocalStorage State Cache',
      'Data Migrations',
    ],
  },
  {
    id: 'design',
    title: 'UI/UX Design',
    description:
      'Crafting user flows, wireframes, and scalable design systems with dark/light theme consistency and accessibility.',
    accent: 'fuchsia',
    skills: [
      'Figma',
      'Wireframing & Mockups',
      'Design Systems',
      'Dark & Light Mode UI',
      'Interactive Prototyping',
      'Accessibility (a11y)',
      'Responsive Mobile Flows',
    ],
  },
  {
    id: 'tools',
    title: 'Development Tools & Cloud Deployment',
    description:
      'Version control, modern build tooling, continuous deployment, and testing workflows across production environments.',
    accent: 'indigo',
    skills: [
      'Git & GitHub',
      'Vercel Deployment',
      'Railway Cloud',
      'Render Hosting',
      'Uvicorn & ASGI',
      'Vite',
      'Turbopack',
      'End-to-End API Testing',
      'Postman API Testing',
      'VS Code',
      'npm / pnpm',
    ],
  },
];
