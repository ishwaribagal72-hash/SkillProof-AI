import { db } from './db.ts';
import { hashPassword, generateVerificationToken } from './auth.ts';
import { scoreToLevel } from './evaluation.ts';

export function seedDatabase(): void {
  const existingUsers = db.prepare(`SELECT COUNT(*) as cnt FROM users`).get() as { cnt: number };
  if (existingUsers.cnt > 0) {
    return;
  }

  // 1. Skills
  const skillDefs = [
    { slug: 'python', name: 'Python', category: 'Programming', description: 'Core scripting, data structures, OOP, and automation using Python 3.' },
    { slug: 'cpp', name: 'C++', category: 'Programming', description: 'Memory-efficient systems programming, STL containers, and performance tuning.' },
    { slug: 'javascript', name: 'JavaScript', category: 'Programming', description: 'Modern ES2022+, asynchronous patterns, DOM manipulation, and runtime behavior.' },
    { slug: 'java', name: 'Java', category: 'Programming', description: 'Object-oriented backend engineering, collections framework, and concurrency.' },
    { slug: 'sql', name: 'SQL', category: 'Data & Databases', description: 'Relational modeling, joins, window functions, indexing, and query optimization.' },
    { slug: 'dsa', name: 'Data Structures', category: 'Computer Science', description: 'Arrays, trees, graphs, hashing, and algorithmic complexity analysis.' },
    { slug: 'problem-solving', name: 'Problem Solving', category: 'Computer Science', description: 'Analytical decomposition, edge-case reasoning, and algorithmic strategy.' },
    { slug: 'machine-learning', name: 'Machine Learning', category: 'AI & Data', description: 'Supervised/unsupervised learning, feature engineering, and model evaluation.' },
    { slug: 'mathematics', name: 'Mathematics', category: 'Foundations', description: 'Linear algebra, calculus, matrices, and optimization foundations for computing.' },
    { slug: 'statistics', name: 'Statistics', category: 'AI & Data', description: 'Probability distributions, hypothesis testing, correlation, and inference.' },
    { slug: 'react', name: 'Frontend & React', category: 'Web Development', description: 'Component architecture, state management, accessibility, and responsive CSS.' },
    { slug: 'backend-apis', name: 'Backend & APIs', category: 'Web Development', description: 'REST API design, authentication, server architecture, and database integration.' },
    { slug: 'cybersecurity', name: 'Cybersecurity', category: 'Security', description: 'Threat modeling, OWASP Top 10, authentication safety, and network defense.' },
    { slug: 'cloud-devops', name: 'Cloud & DevOps', category: 'Infrastructure', description: 'CI/CD pipelines, containers, cloud deployment, monitoring, and IaC basics.' },
    { slug: 'ui-ux', name: 'UI/UX Design', category: 'Design', description: 'User research, wireframing, visual hierarchy, prototyping, and usability testing.' },
  ];

  const insertSkill = db.prepare(`INSERT INTO skills (slug, name, category, description) VALUES (?, ?, ?, ?)`);
  const skillMap = new Map<string, number>();
  const getSkill = (slug: string): number => { const v = skillMap.get(slug); if (v === undefined) throw new Error("Missing skill: " + slug); return v; };
  for (const s of skillDefs) {
    const res = insertSkill.run(s.slug, s.name, s.category, s.description);
    skillMap.set(s.slug, Number(res.lastInsertRowid));
  }

  // 2. Careers (all 12 required careers with competency weights totaling EXACTLY 100%)
  const careerDefs = [
    {
      slug: 'ai-ml-engineer',
      title: 'AI/ML Engineer',
      category: 'AI & Data',
      description: 'Designs, trains, evaluates, and deploys machine learning models and intelligent data pipelines into reliable software systems.',
      demandOutlook: 'High Growth',
      technicalSkills: ['Python', 'Machine Learning', 'Mathematics', 'Statistics', 'SQL', 'Data Structures'],
      supportingSkills: ['Git & Version Control', 'Model Evaluation', 'Experiment Tracking', 'Technical Documentation'],
      suggestedProjects: ['Predictive Student Retention Model with SHAP', 'Image Quality Classifier with FastAPI', 'Time-Series Energy Demand Forecaster'],
      roadmap: ['Strengthen Linear Algebra & Probability', 'Master Python Data Stack', 'Build & Evaluate End-to-End ML Pipelines', 'Deploy Reproducible Inference APIs'],
      competencies: [
        { slug: 'python', level: 80, weight: 25, importance: 'Core' },
        { slug: 'machine-learning', level: 75, weight: 25, importance: 'Core' },
        { slug: 'mathematics', level: 70, weight: 15, importance: 'High' },
        { slug: 'statistics', level: 70, weight: 10, importance: 'High' },
        { slug: 'dsa', level: 65, weight: 10, importance: 'Supporting' },
        { slug: 'sql', level: 65, weight: 10, importance: 'Supporting' },
        { slug: 'problem-solving', level: 75, weight: 5, importance: 'Supporting' },
      ],
    },
    {
      slug: 'data-analyst',
      title: 'Data Analyst',
      category: 'AI & Data',
      description: 'Transforms raw operational datasets into validated SQL queries, visual dashboards, and decision-ready business insights.',
      demandOutlook: 'Strong Demand',
      technicalSkills: ['SQL', 'Python', 'Statistics', 'Mathematics'],
      supportingSkills: ['Data Visualization', 'Stakeholder Storytelling', 'Spreadsheet Modeling'],
      suggestedProjects: ['Campus Placement Trend Dashboard', 'E-Commerce Funnel Churn Analysis', 'SQL Cohort Retention Notebook'],
      roadmap: ['Master Relational SQL & Window Functions', 'Learn Statistical Testing', 'Automate Reports in Python', 'Design Executive Dashboards'],
      competencies: [
        { slug: 'sql', level: 80, weight: 35, importance: 'Core' },
        { slug: 'statistics', level: 75, weight: 25, importance: 'Core' },
        { slug: 'python', level: 70, weight: 20, importance: 'High' },
        { slug: 'problem-solving', level: 70, weight: 10, importance: 'Supporting' },
        { slug: 'mathematics', level: 60, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'data-scientist',
      title: 'Data Scientist',
      category: 'AI & Data',
      description: 'Combines statistical inference, machine learning, and domain experimentation to solve ambiguous quantitative problems.',
      demandOutlook: 'High Growth',
      technicalSkills: ['Python', 'Statistics', 'Machine Learning', 'SQL', 'Mathematics'],
      supportingSkills: ['A/B Testing', 'Causal Inference', 'Executive Communication'],
      suggestedProjects: ['A/B Testing Simulator for EdTech UX', 'Customer Lifetime Value Regression Study', 'NLP Course Feedback Analyzer'],
      roadmap: ['Deepen Probability & Inference', 'Practice Feature Engineering', 'Ship Statistical Case Studies', 'Validate Models Against Bias'],
      competencies: [
        { slug: 'python', level: 80, weight: 25, importance: 'Core' },
        { slug: 'statistics', level: 80, weight: 25, importance: 'Core' },
        { slug: 'machine-learning', level: 75, weight: 20, importance: 'Core' },
        { slug: 'sql', level: 70, weight: 15, importance: 'High' },
        { slug: 'mathematics', level: 75, weight: 15, importance: 'High' },
      ],
    },
    {
      slug: 'python-developer',
      title: 'Python Developer',
      category: 'Software Engineering',
      description: 'Builds scalable backend services, automation scripts, APIs, and data utilities in Python with clean testing practices.',
      demandOutlook: 'Strong Demand',
      technicalSkills: ['Python', 'Backend & APIs', 'SQL', 'Data Structures', 'Problem Solving'],
      supportingSkills: ['Pytest', 'Virtual Environments', 'REST Design'],
      suggestedProjects: ['Automated PDF Certificate Verifier', 'Task Queue API with FastAPI', 'CSV Data Normalization CLI'],
      roadmap: ['Master Pythonic Idioms & OOP', 'Design Clean REST APIs', 'Optimize SQL Queries', 'Write Automated Test Suites'],
      competencies: [
        { slug: 'python', level: 85, weight: 35, importance: 'Core' },
        { slug: 'backend-apis', level: 75, weight: 25, importance: 'Core' },
        { slug: 'sql', level: 70, weight: 15, importance: 'High' },
        { slug: 'dsa', level: 70, weight: 15, importance: 'High' },
        { slug: 'problem-solving', level: 75, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'full-stack-developer',
      title: 'Full Stack Developer',
      category: 'Web Development',
      description: 'Owns end-to-end web features across responsive frontend interfaces, server-side APIs, relational databases, and deployment.',
      demandOutlook: 'High Growth',
      technicalSkills: ['JavaScript', 'Frontend & React', 'Backend & APIs', 'SQL', 'Problem Solving'],
      supportingSkills: ['Authentication Safety', 'Accessibility', 'CI/CD Basics'],
      suggestedProjects: ['Student Event Ticketing Platform', 'Collaborative Study Kanban App', 'Real-Time Lab Equipment Booking Portal'],
      roadmap: ['Build Modern React UIs', 'Architect Secure REST APIs', 'Model Relational Schemas', 'Deploy & Monitor Full-Stack Apps'],
      competencies: [
        { slug: 'javascript', level: 80, weight: 25, importance: 'Core' },
        { slug: 'react', level: 80, weight: 25, importance: 'Core' },
        { slug: 'backend-apis', level: 75, weight: 25, importance: 'Core' },
        { slug: 'sql', level: 70, weight: 15, importance: 'High' },
        { slug: 'problem-solving', level: 70, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'frontend-developer',
      title: 'Frontend Developer',
      category: 'Web Development',
      description: 'Crafts fast, accessible, responsive web interfaces using modern JavaScript, React, TypeScript, and thoughtful UI engineering.',
      demandOutlook: 'Strong Demand',
      technicalSkills: ['JavaScript', 'Frontend & React', 'UI/UX Design', 'Problem Solving'],
      supportingSkills: ['Web Performance', 'WCAG Accessibility', 'Component Testing'],
      suggestedProjects: ['Accessible Design System Component Kit', 'Interactive Data Visualization Explorer', 'Offline-Ready Flashcard PWA'],
      roadmap: ['Solidify Core JavaScript & Async', 'Architect Reusable React Patterns', 'Apply Design & Accessibility Standards', 'Optimize Core Web Vitals'],
      competencies: [
        { slug: 'javascript', level: 85, weight: 35, importance: 'Core' },
        { slug: 'react', level: 85, weight: 35, importance: 'Core' },
        { slug: 'ui-ux', level: 70, weight: 20, importance: 'High' },
        { slug: 'problem-solving', level: 65, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'backend-developer',
      title: 'Backend Developer',
      category: 'Web Development',
      description: 'Engineers reliable server-side APIs, distributed workflows, authentication layers, and high-integrity data storage systems.',
      demandOutlook: 'Strong Demand',
      technicalSkills: ['Backend & APIs', 'SQL', 'Data Structures', 'Java', 'Python'],
      supportingSkills: ['Caching', 'Rate Limiting', 'API Observability'],
      suggestedProjects: ['Role-Based Auth Microservice', 'Audit Log Ingestion Engine', 'Library Inventory REST API'],
      roadmap: ['Master API Design & Security', 'Deepen Relational Database Indexing', 'Learn Concurrency & Caching', 'Add Automated Load Tests'],
      competencies: [
        { slug: 'backend-apis', level: 85, weight: 30, importance: 'Core' },
        { slug: 'sql', level: 80, weight: 25, importance: 'Core' },
        { slug: 'dsa', level: 75, weight: 20, importance: 'High' },
        { slug: 'java', level: 70, weight: 15, importance: 'Supporting' },
        { slug: 'cybersecurity', level: 65, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'software-engineer',
      title: 'Software Engineer',
      category: 'Software Engineering',
      description: 'Designs maintainable software across core computer science fundamentals, systems programming, testing, and collaborative delivery.',
      demandOutlook: 'Consistent Core',
      technicalSkills: ['Data Structures', 'Problem Solving', 'C++', 'Python', 'SQL'],
      supportingSkills: ['System Design', 'Code Review', 'Unit Testing'],
      suggestedProjects: ['LRU Cache & Benchmark Suite in C++', 'CLI Expense Ledger with SQLite', 'Multi-Threaded Task Scheduler'],
      roadmap: ['Master Core DSA & Complexity', 'Practice Clean Systems Coding', 'Understand Databases & Networking', 'Ship Tested Team Projects'],
      competencies: [
        { slug: 'dsa', level: 80, weight: 30, importance: 'Core' },
        { slug: 'problem-solving', level: 80, weight: 25, importance: 'Core' },
        { slug: 'cpp', level: 75, weight: 20, importance: 'High' },
        { slug: 'python', level: 70, weight: 15, importance: 'High' },
        { slug: 'sql', level: 65, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'cybersecurity-analyst',
      title: 'Cybersecurity Analyst',
      category: 'Security',
      description: 'Protects web applications, infrastructure, and user data through threat modeling, vulnerability triage, and defensive controls.',
      demandOutlook: 'High Growth',
      technicalSkills: ['Cybersecurity', 'Python', 'Backend & APIs', 'SQL'],
      supportingSkills: ['Incident Response', 'SIEM Monitoring', 'OWASP Auditing'],
      suggestedProjects: ['OWASP Vulnerability Audit Report', 'Log Anomaly Detector in Python', 'Password Policy & Hashing Lab'],
      roadmap: ['Master Security Fundamentals & OWASP', 'Learn Network & API Hardening', 'Automate Log Analysis in Python', 'Document Remediation Playbooks'],
      competencies: [
        { slug: 'cybersecurity', level: 85, weight: 40, importance: 'Core' },
        { slug: 'python', level: 70, weight: 20, importance: 'High' },
        { slug: 'backend-apis', level: 70, weight: 20, importance: 'High' },
        { slug: 'sql', level: 65, weight: 10, importance: 'Supporting' },
        { slug: 'problem-solving', level: 70, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'cloud-engineer',
      title: 'Cloud Engineer',
      category: 'Infrastructure',
      description: 'Architects scalable, cost-aware cloud deployments with IAM governance, container orchestration, and resilient networking.',
      demandOutlook: 'High Growth',
      technicalSkills: ['Cloud & DevOps', 'Backend & APIs', 'Python', 'Cybersecurity'],
      supportingSkills: ['Linux Administration', 'Cost Optimization', 'Observability'],
      suggestedProjects: ['Containerized Three-Tier Web App', 'Automated Backup & Restore Script', 'Cloud IAM Least-Privilege Audit'],
      roadmap: ['Build Strong Linux & Networking Skills', 'Containerize Applications', 'Automate Infrastructure Provisioning', 'Implement Cloud Security Controls'],
      competencies: [
        { slug: 'cloud-devops', level: 85, weight: 40, importance: 'Core' },
        { slug: 'backend-apis', level: 70, weight: 20, importance: 'High' },
        { slug: 'python', level: 70, weight: 20, importance: 'High' },
        { slug: 'cybersecurity', level: 65, weight: 10, importance: 'Supporting' },
        { slug: 'sql', level: 60, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'devops-engineer',
      title: 'DevOps Engineer',
      category: 'Infrastructure',
      description: 'Automates build, test, security scanning, deployment, and reliability workflows connecting software development and operations.',
      demandOutlook: 'Strong Demand',
      technicalSkills: ['Cloud & DevOps', 'Python', 'Backend & APIs', 'Cybersecurity'],
      supportingSkills: ['CI/CD Pipelines', 'Monitoring & Alerting', 'Release Automation'],
      suggestedProjects: ['Zero-Downtime CI/CD Demo Pipeline', 'Service Health Monitoring Stack', 'Automated Secret Scanning Hook'],
      roadmap: ['Master Git Workflows & CI/CD', 'Learn Containerization & Compose', 'Build Scripting Automation', 'Practice Incident Postmortems'],
      competencies: [
        { slug: 'cloud-devops', level: 85, weight: 45, importance: 'Core' },
        { slug: 'python', level: 75, weight: 20, importance: 'High' },
        { slug: 'problem-solving', level: 70, weight: 15, importance: 'High' },
        { slug: 'backend-apis', level: 65, weight: 10, importance: 'Supporting' },
        { slug: 'cybersecurity', level: 65, weight: 10, importance: 'Supporting' },
      ],
    },
    {
      slug: 'ui-ux-designer',
      title: 'UI/UX Designer',
      category: 'Design',
      description: 'Translates user needs into clear information architecture, accessible interaction patterns, cohesive visual systems, and prototypes.',
      demandOutlook: 'Steady Demand',
      technicalSkills: ['UI/UX Design', 'Frontend & React', 'JavaScript'],
      supportingSkills: ['User Interviews', 'Usability Testing', 'Design Tokens'],
      suggestedProjects: ['Campus Portal Usability Redesign', 'Accessible SaaS Component Library', 'Interactive Career Onboarding Prototype'],
      roadmap: ['Practice User Research & Flows', 'Master Typography & Layout Hierarchy', 'Validate Accessibility Contrast', 'Collaborate with Frontend Code'],
      competencies: [
        { slug: 'ui-ux', level: 85, weight: 50, importance: 'Core' },
        { slug: 'react', level: 65, weight: 20, importance: 'High' },
        { slug: 'javascript', level: 60, weight: 15, importance: 'Supporting' },
        { slug: 'problem-solving', level: 70, weight: 15, importance: 'Supporting' },
      ],
    },
  ];

  const insertCareer = db.prepare(`
    INSERT INTO careers (slug, title, category, description, technical_skills_json, supporting_skills_json, suggested_projects_json, learning_roadmap_json, demand_outlook)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCareerComp = db.prepare(`
    INSERT INTO career_competencies (career_id, skill_id, required_level, weight, importance)
    VALUES (?, ?, ?, ?, ?)
  `);
  const careerMap = new Map<string, number>();
  const getCareer = (slug: string): number => { const v = careerMap.get(slug); if (v === undefined) throw new Error("Missing career: " + slug); return v; };

  for (const c of careerDefs) {
    const res = insertCareer.run(
      c.slug,
      c.title,
      c.category,
      c.description,
      JSON.stringify(c.technicalSkills),
      JSON.stringify(c.supportingSkills),
      JSON.stringify(c.suggestedProjects),
      JSON.stringify(c.roadmap),
      c.demandOutlook
    );
    const careerId = Number(res.lastInsertRowid);
    careerMap.set(c.slug, careerId);
    for (const comp of c.competencies) {
      const skillId = getSkill(comp.slug);
      if (skillId) {
        insertCareerComp.run(careerId, skillId, comp.level, comp.weight, comp.importance);
      }
    }
  }

  // 3. Users (Demo Mode Accounts)
  const demoPassHash = hashPassword('DemoPass@2026');
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, full_name, role, avatar_url, is_demo)
    VALUES (?, ?, ?, ?, ?, 1)
  `);

  const adminUserId = Number(insertUser.run(
    'dean@puneinstitute.edu',
    demoPassHash,
    'Dr. Arvind Deshmukh',
    'college',
    '/src/assets/images/avatar_admin_dean_1798188904233.jpg'
  ).lastInsertRowid);

  const studentAaravUserId = Number(insertUser.run(
    'aarav.patil@student.edu',
    demoPassHash,
    'Aarav Patil',
    'student',
    '/src/assets/images/avatar_student_aarav_1798188905574.jpg'
  ).lastInsertRowid);

  const studentMeeraUserId = Number(insertUser.run(
    'meera.kulkarni@student.edu',
    demoPassHash,
    'Meera Kulkarni',
    'student',
    '/src/assets/images/avatar_student_meera_1798188901396.jpg'
  ).lastInsertRowid);

  const studentVikramUserId = Number(insertUser.run(
    'vikram.desai@student.edu',
    demoPassHash,
    'Vikram Desai',
    'student',
    null
  ).lastInsertRowid);

  const studentSnehaUserId = Number(insertUser.run(
    'sneha.joshi@student.edu',
    demoPassHash,
    'Sneha Joshi',
    'student',
    null
  ).lastInsertRowid);

  const studentKaranUserId = Number(insertUser.run(
    'karan.nair@student.edu',
    demoPassHash,
    'Karan Nair',
    'student',
    null
  ).lastInsertRowid);

  const employerUserId = Number(insertUser.run(
    'rohan.mehta@veritylabs.com',
    demoPassHash,
    'Rohan Mehta',
    'employer',
    '/src/assets/images/avatar_recruiter_rohan_1798188902963.jpg'
  ).lastInsertRowid);

  // 4. College Profile
  const collegeId = Number(db.prepare(`
    INSERT INTO college_profiles (admin_user_id, college_name, university, city, website, accreditation, departments_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    adminUserId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'Pune, Maharashtra',
    'https://piec.example.edu',
    'NAAC Grade A+ (Demo)',
    JSON.stringify(['Computer Engineering', 'Information Technology', 'AI & Data Science', 'Electronics & Telecom'])
  ).lastInsertRowid);

  // 5. Employer Profile
  const employerId = Number(db.prepare(`
    INSERT INTO employer_profiles (user_id, company_name, industry, company_size, website, location, description, hiring_roles_json, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    employerUserId,
    'Verity Labs Technologies',
    'Applied AI & Enterprise Software',
    '250-500',
    'https://veritylabs.example.com',
    'Pune & Bengaluru',
    'Product engineering organization hiring early-career developers and analysts based on verified practical competency evidence.',
    JSON.stringify(['AI/ML Engineer Intern', 'Full Stack Developer', 'Data Analyst'])
  ).lastInsertRowid);

  // 6. Student Profiles (4 discoverable public, 1 private to demonstrate employer privacy enforcement!)
  const insertStudent = db.prepare(`
    INSERT INTO student_profiles (
      user_id, college_id, college_name, university, branch, academic_year, graduation_year,
      target_career_id, experience_level, learning_goals, career_interests_json, self_declared_skills_json,
      headline, bio, achievements_json, github_url, linkedin_url, onboarding_completed, discoverable, portfolio_public, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1)
  `);

  const aaravId = Number(insertStudent.run(
    studentAaravUserId,
    collegeId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'Computer Engineering',
    'Third Year (TE)',
    '2027',
    getCareer('ai-ml-engineer'),
    'Intermediate',
    'Strengthen Machine Learning fundamentals, linear algebra, and SQL query optimization ahead of DIPEX showcase and internship drives.',
    JSON.stringify(['AI/ML Engineer', 'Python Developer', 'Data Analyst']),
    JSON.stringify(['Python', 'C++', 'SQL', 'Problem Solving', 'Machine Learning']),
    'Computer Engineering student focused on applied Python and ML systems',
    'Passionate about turning theoretical models into clean, reproducible software tools. Currently verifying core competencies for AI/ML Engineering roles.',
    JSON.stringify(['DIPEX 2026 Departmental Nominee', 'Solved 140+ algorithmic practice problems', 'Technical Lead — Campus Coding Circle']),
    'https://github.com/aarav-demo',
    'https://linkedin.com/in/aarav-demo',
    1,
    1
  ).lastInsertRowid);

  const meeraId = Number(insertStudent.run(
    studentMeeraUserId,
    collegeId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'AI & Data Science',
    'Final Year (BE)',
    '2026',
    getCareer('data-scientist'),
    'Advanced',
    'Ship interpretable statistical case studies and strengthen production SQL performance.',
    JSON.stringify(['Data Scientist', 'Data Analyst', 'AI/ML Engineer']),
    JSON.stringify(['Python', 'SQL', 'Statistics', 'Machine Learning', 'Mathematics']),
    'Final-year AI & Data Science candidate focused on statistical modeling',
    'Experienced with exploratory data analysis, hypothesis testing, and building transparent reporting pipelines using Python and SQL.',
    JSON.stringify(['Best Paper — Undergraduate Analytics Colloquium', 'Top 5% departmental SQL challenge']),
    'https://github.com/meera-demo',
    'https://linkedin.com/in/meera-demo',
    1,
    1
  ).lastInsertRowid);

  const vikramId = Number(insertStudent.run(
    studentVikramUserId,
    collegeId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'Information Technology',
    'Final Year (BE)',
    '2026',
    getCareer('full-stack-developer'),
    'Intermediate',
    'Build accessible full-stack React and Node.js applications with strong relational database design.',
    JSON.stringify(['Full Stack Developer', 'Frontend Developer', 'Backend Developer']),
    JSON.stringify(['JavaScript', 'Frontend & React', 'Backend & APIs', 'SQL']),
    'Full-stack builder focused on React, TypeScript, and clean REST APIs',
    'Enjoys crafting intuitive web apps backed by well-modeled databases and thorough automated tests.',
    JSON.stringify(['Winner — Smart Campus Hackathon 2025']),
    'https://github.com/vikram-demo',
    'https://linkedin.com/in/vikram-demo',
    1,
    1
  ).lastInsertRowid);

  const snehaId = Number(insertStudent.run(
    studentSnehaUserId,
    collegeId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'Computer Engineering',
    'Third Year (TE)',
    '2027',
    getCareer('cybersecurity-analyst'),
    'Intermediate',
    'Deepen web security auditing, Python automation, and secure API engineering.',
    JSON.stringify(['Cybersecurity Analyst', 'Cloud Engineer']),
    JSON.stringify(['Cybersecurity', 'Python', 'Backend & APIs']),
    'Security-minded engineering student learning defensive app design',
    'Focused on OWASP auditing, safe authentication patterns, and automated log triage.',
    JSON.stringify(['Campus CTF Finalist 2025']),
    'https://github.com/sneha-demo',
    'https://linkedin.com/in/sneha-demo',
    1,
    1
  ).lastInsertRowid);

  // Karan has discoverable = 0 and portfolio_public = 0 to prove privacy controls!
  const karanId = Number(insertStudent.run(
    studentKaranUserId,
    collegeId,
    'Pune Institute of Engineering & Computing',
    'Savitribai Phule Pune University',
    'Electronics & Telecom',
    'Second Year (SE)',
    '2028',
    getCareer('software-engineer'),
    'Beginner',
    'Build C++ and Data Structures fundamentals before enabling employer visibility.',
    JSON.stringify(['Software Engineer']),
    JSON.stringify(['C++', 'Data Structures']),
    'Private draft profile',
    'Working on core programming assessments.',
    JSON.stringify([]),
    '',
    '',
    0,
    0
  ).lastInsertRowid);

  // 7. Rich Assessments (MCQ, Coding, Debugging, Practical)
  const insertAssessment = db.prepare(`
    INSERT INTO assessments (
      slug, title, skill_id, type, difficulty, duration_minutes, total_marks,
      description, instructions, language, starter_code, problem_statement,
      examples_json, expected_patterns_json, solution_explanation, is_published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const insertQ = db.prepare(`
    INSERT INTO questions (assessment_id, topic, prompt, code_snippet, options_json, correct_option_index, marks, explanation)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertTC = db.prepare(`
    INSERT INTO test_cases (assessment_id, input_text, expected_output, description, check_tokens_json, is_hidden, marks)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // Assessment 1: Python Fundamentals MCQ
  const pyMcqId = Number(insertAssessment.run(
    'python-core-mcq',
    'Python Core Competency Assessment',
    getSkill('python'),
    'mcq',
    'Intermediate',
    20,
    50,
    'Evaluates practical command of Python data structures, scoping, functions, comprehensions, and algorithmic behavior.',
    'Answer all 5 multiple-choice questions within 20 minutes. Official marks are calculated automatically with topic-level explanations shown immediately after submission.',
    'Python', null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(pyMcqId, 'Lists & Dictionaries', 'What is the time complexity of looking up a key in a Python dictionary on average?', null,
    JSON.stringify(['O(1)', 'O(log n)', 'O(n)', 'O(n log n)']), 0, 10,
    'Python dictionaries are implemented as hash tables, giving O(1) average-case lookup time.');
  insertQ.run(pyMcqId, 'Loops & Functions', 'What happens when a mutable list is used as a default argument in a Python function?',
    'def add_item(x, items=[]):\n    items.append(x)\n    return items',
    JSON.stringify(['A fresh list is created on every call', 'The same list object is reused across calls', 'Python raises a TypeError', 'It converts the list to a tuple']), 1, 10,
    'Default arguments are evaluated once at function definition time, so reusing a mutable default shares state across calls.');
  insertQ.run(pyMcqId, 'Basics', 'Which expression creates a dictionary mapping each word w in words to its length?', null,
    JSON.stringify(['{w: len(w) for w in words}', '[w: len(w) for w in words]', 'dict(w, len(w) for w in words)', '(w -> len(w) for w in words)']), 0, 10,
    'Dictionary comprehensions use curly braces with key: value syntax.');
  insertQ.run(pyMcqId, 'Problem Solving', 'What is the output of [x*x for x in range(5) if x % 2 == 0]?', null,
    JSON.stringify(['[0, 4, 16]', '[1, 9, 25]', '[0, 1, 4, 9, 16]', '[4, 16]']), 0, 10,
    'Even integers in range(5) are 0, 2, and 4; squaring them yields [0, 4, 16].');
  insertQ.run(pyMcqId, 'Lists & Dictionaries', 'Which statement accurately describes Python tuple immutability?', null,
    JSON.stringify(['Elements cannot be reassigned after creation', 'Tuples cannot hold lists inside them', 'Tuples are always slower than lists', 'Tuples cannot be dictionary keys']), 0, 10,
    'Tuple references cannot be reassigned once created, though a nested mutable object inside a tuple may still mutate.');

  // Assessment 2: SQL & Relational Modeling MCQ
  const sqlMcqId = Number(insertAssessment.run(
    'sql-practical-mcq',
    'SQL Querying & Relational Design',
    getSkill('sql'),
    'mcq',
    'Intermediate',
    20,
    50,
    'Tests joins, aggregation filters, window functions, indexing, and normalization trade-offs used in analytics and backend engineering.',
    'Complete all 5 questions carefully. Each question carries 10 marks with zero negative marking.',
    'SQL', null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(sqlMcqId, 'Joins', 'Which JOIN returns all rows from the left table and matched rows from the right table (NULL when unmatched)?', null,
    JSON.stringify(['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'NATURAL JOIN']), 1, 10,
    'LEFT JOIN preserves every row from the left table and fills unmatched right-side columns with NULL.');
  insertQ.run(sqlMcqId, 'Aggregation', 'Which clause filters grouped rows AFTER GROUP BY aggregation?', null,
    JSON.stringify(['WHERE', 'HAVING', 'ORDER BY', 'LIMIT']), 1, 10,
    'WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY.');
  insertQ.run(sqlMcqId, 'Window Functions', 'Which window function ranks rows with no gaps when two rows tie for the same score?', null,
    JSON.stringify(['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()', 'NTILE(4)']), 2, 10,
    'DENSE_RANK() assigns identical ranks to ties without skipping the next rank integer.');
  insertQ.run(sqlMcqId, 'Indexing', 'Why might adding too many indexes hurt write-heavy SQL tables?', null,
    JSON.stringify(['Indexes block SELECT queries', 'Every INSERT/UPDATE/DELETE must also update indexes', 'Indexes delete duplicate rows', 'Indexes disable primary keys']), 1, 10,
    'Indexes accelerate reads but add storage and maintenance overhead on write operations.');
  insertQ.run(sqlMcqId, 'Security', 'What is the safest defense against SQL injection when running dynamic user queries?', null,
    JSON.stringify(['Escape quotes with regex', 'Parameterized queries / prepared statements', 'Convert input to uppercase', 'Hide table names in comments']), 1, 10,
    'Parameterized queries strictly separate SQL structure from untrusted data values.');

  // Assessment 3: Machine Learning Fundamentals MCQ
  const mlMcqId = Number(insertAssessment.run(
    'ml-foundations-mcq',
    'Machine Learning Foundations',
    getSkill('machine-learning'),
    'mcq',
    'Intermediate',
    25,
    50,
    'Evaluates bias-variance trade-off, evaluation metrics, cross-validation, data leakage prevention, and regularization.',
    'Review each scenario carefully. Marks contribute directly to your AI/ML competency record.',
    null, null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(mlMcqId, 'Model Evaluation', 'For a medical screening dataset with 2% positive cases, which metric is more informative than raw accuracy?', null,
    JSON.stringify(['Precision / Recall & F1-Score', 'Training loss only', 'R-squared', 'Number of features']), 0, 10,
    'On imbalanced classes, predicting the majority class gets 98% accuracy while missing every positive case.');
  insertQ.run(mlMcqId, 'Generalization', 'What does high training accuracy paired with low validation accuracy indicate?', null,
    JSON.stringify(['Underfitting', 'Overfitting (high variance)', 'Perfect calibration', 'Insufficient learning rate']), 1, 10,
    'Overfitting happens when a model memorizes noise in the training set and generalizes poorly to unseen data.');
  insertQ.run(mlMcqId, 'Data Hygiene', 'Fitting a StandardScaler on the entire dataset before splitting into train and test sets causes:', null,
    JSON.stringify(['Faster convergence only', 'Data leakage into evaluation', 'Class balancing', 'Automatic regularization']), 1, 10,
    'Scaling parameters must be fit strictly on training data to avoid leaking test statistics.');
  insertQ.run(mlMcqId, 'Regularization', 'How does L1 (Lasso) regularization differ from L2 (Ridge)?', null,
    JSON.stringify(['L1 can drive unimportant feature weights exactly to zero', 'L2 removes rows from the dataset', 'L1 only works on trees', 'L2 increases model complexity']), 0, 10,
    'L1 penalty encourages sparsity by shrinking some coefficients cleanly to zero.');
  insertQ.run(mlMcqId, 'Validation', 'Why use k-fold cross-validation instead of a single train/test split?', null,
    JSON.stringify(['It produces a more reliable estimate across data folds', 'It eliminates the need for a test metric', 'It guarantees zero overfitting', 'It skips hyperparameter tuning']), 0, 10,
    'K-fold validation averages performance over multiple splits, reducing variance in evaluation.');

  // Assessment 4: Data Structures & Problem Solving MCQ
  const dsaMcqId = Number(insertAssessment.run(
    'dsa-problem-solving-mcq',
    'Data Structures & Complexity Analysis',
    getSkill('dsa'),
    'mcq',
    'Intermediate',
    20,
    50,
    'Assesses algorithmic reasoning across stacks, queues, trees, graphs, sorting, and Big-O complexity.',
    'Choose the single best option for each problem.',
    null, null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(dsaMcqId, 'Complexity', 'What is the worst-case time complexity of binary search on a sorted array of n items?', null,
    JSON.stringify(['O(1)', 'O(log n)', 'O(n)', 'O(n log n)']), 1, 10,
    'Binary search halves the remaining search space on every step.');
  insertQ.run(dsaMcqId, 'Trees', 'Which traversal of a Binary Search Tree produces values in sorted ascending order?', null,
    JSON.stringify(['Pre-order', 'In-order', 'Post-order', 'Level-order']), 1, 10,
    'In-order visits Left -> Root -> Right, yielding sorted values for a valid BST.');
  insertQ.run(dsaMcqId, 'Graphs', 'Which data structure powers Breadth-First Search (BFS)?', null,
    JSON.stringify(['Stack', 'Queue', 'Min-Heap', 'Trie']), 1, 10,
    'BFS explores neighbors level by level using a FIFO queue.');
  insertQ.run(dsaMcqId, 'Sorting', 'Which sorting algorithm guarantees O(n log n) worst-case time and stability?', null,
    JSON.stringify(['Quick Sort', 'Merge Sort', 'Selection Sort', 'Bubble Sort']), 1, 10,
    'Merge sort consistently runs in O(n log n) and preserves relative order of equal keys.');
  insertQ.run(dsaMcqId, 'Problem Solving', 'To detect a cycle in a singly linked list with O(1) extra memory, you should use:', null,
    JSON.stringify(['Hash set of visited nodes', 'Fast and slow pointers (Floyd algorithm)', 'Recursive reversal', 'Copying into an array']), 1, 10,
    'Two pointers moving at 1x and 2x speeds detect cycles in O(n) time and O(1) space.');

  // Assessment 5: Coding Challenge — Python Two-Sum / Frequency Analyzer
  const pyCodeId = Number(insertAssessment.run(
    'python-coding-two-sum',
    'Coding: Optimal Two-Sum Pair Finder',
    getSkill('python'),
    'coding',
    'Intermediate',
    30,
    100,
    'Implement an O(n) hash-map solution in Python to return indices of two numbers summing to a target value.',
    'Write a clean Python function named two_sum(nums, target). Note: Evaluations run in SkillProof’s safe simulated verification sandbox (no arbitrary server execution).',
    'Python',
    `def two_sum(nums, target):\n    # Use a dictionary to store seen values -> index\n    seen = {}\n    # TODO: iterate through nums and return [seen[complement], i]\n    return []`,
    'Given an array of integers `nums` and an integer `target`, return the indices `[i, j]` of the two numbers such that they add up to `target`. Aim for O(n) time complexity using a hash map (dictionary), and handle negative numbers and missing pairs safely by returning `[]`.',
    JSON.stringify([
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 9' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'nums[1] + nums[2] == 6' },
    ]),
    JSON.stringify(['def two_sum', 'return']),
    'Store each visited number’s index in a dictionary. For each element, check whether complement = target - num is already in the dictionary; if so, return [seen[complement], i].'
  ).lastInsertRowid);

  insertTC.run(pyCodeId, '[2, 7, 11, 15], 9', '[0, 1]', 'Defines two_sum function signature', JSON.stringify(['def two_sum', 'target']), 0, 20);
  insertTC.run(pyCodeId, '[3, 2, 4], 6', '[1, 2]', 'Uses hash map lookup for O(n) time', JSON.stringify(['seen|dict|map|{']), 0, 30);
  insertTC.run(pyCodeId, '[3, 3], 6', '[0, 1]', 'Computes complement and checks membership', JSON.stringify(['target -|target-', 'in ']), 0, 30);
  insertTC.run(pyCodeId, '[1, 2, 3], 99', '[]', 'Handles missing pair gracefully', JSON.stringify(['return []|return none|return []']), 1, 20);

  // Assessment 6: Debugging Challenge — Fix Broken Python Average Calculator
  const pyDebugId = Number(insertAssessment.run(
    'python-debug-moving-average',
    'Debugging: Fix Division & Off-by-One Bugs',
    getSkill('problem-solving'),
    'debugging',
    'Beginner',
    20,
    100,
    'Inspect a buggy score-averaging function, identify three logical bugs, and submit the corrected version.',
    'Review the starter code carefully. Fix empty-list handling, loop indexing, and floating-point division. Evaluated via SkillProof’s safe simulated sandbox.',
    'Python',
    `def calculate_average(scores):\n    total = 0\n    for i in range(1, len(scores)):\n        total += scores[i]\n    return total // len(scores)`,
    'The starter function `calculate_average(scores)` fails on three cases:\n1. It skips the first score because the loop starts at index `1` instead of `0`.\n2. It uses integer floor division (`//`) instead of true division (`/`).\n3. It crashes with `ZeroDivisionError` when given an empty list `[]`.\n\nFix all three issues and return `0` (or `0.0`) for empty inputs.',
    JSON.stringify([
      { input: '[80, 90, 100]', output: '90.0', explanation: 'Includes index 0 and computes accurate mean' },
      { input: '[]', output: '0.0', explanation: 'Safely handles empty list without crashing' },
    ]),
    JSON.stringify(['def calculate_average', 'return']),
    'Add an `if not scores: return 0.0` guard, iterate directly over `scores` or start range at 0, and use `/` instead of `//`.'
  ).lastInsertRowid);

  insertTC.run(pyDebugId, '[]', '0.0', 'Empty-list ZeroDivisionError guard', JSON.stringify(['if not scores|len(scores) == 0|len(scores)==0']), 0, 35);
  insertTC.run(pyDebugId, '[80, 90, 100]', '90.0', 'Fixes off-by-one loop to include index 0', JSON.stringify(['for s in scores|for score in scores|range(0,|range(len(scores))|sum(scores)']), 0, 35);
  insertTC.run(pyDebugId, '[75, 80]', '77.5', 'Uses true floating-point division (/)', JSON.stringify(['/ len(scores)|/len(scores)']), 0, 30);

  // Assessment 7: Practical JavaScript Coding Challenge
  const jsCodeId = Number(insertAssessment.run(
    'js-practical-debounce',
    'Practical Task: Implement Rate-Limited Debounce Utility',
    getSkill('javascript'),
    'practical',
    'Intermediate',
    25,
    100,
    'Implement a reusable debounce(fn, delay) utility used in search bars and live analytics filters.',
    'Write clean modern JavaScript using closures and clearTimeout/setTimeout. Evaluated in SkillProof’s safe simulated sandbox.',
    'JavaScript',
    `function debounce(fn, delay) {\n  // Track active timer ID here\n  return function (...args) {\n    // Reset timer and invoke fn after delay ms\n  };\n}`,
    'Implement `debounce(fn, delay)` so rapid consecutive calls cancel any pending timer and invoke `fn` only after `delay` milliseconds of inactivity while preserving arguments (`...args`).',
    JSON.stringify([
      { input: 'debounce(save, 300) called 3x within 100ms', output: 'save invoked once after 300ms', explanation: 'Earlier timers cleared before firing' },
    ]),
    JSON.stringify(['clearTimeout', 'setTimeout']),
    'Store `let timer;` in the outer closure, call `clearTimeout(timer)` on each call, and schedule `timer = setTimeout(() => fn.apply(this, args), delay)`.'
  ).lastInsertRowid);

  insertTC.run(jsCodeId, 'Closure timer state', 'Persists across calls', 'Declares timer state in closure scope', JSON.stringify(['let timer|let timeout|let id|let timerid']), 0, 30);
  insertTC.run(jsCodeId, 'Rapid invocation', 'Cancels previous timer', 'Calls clearTimeout before rescheduling', JSON.stringify(['cleartimeout']), 0, 35);
  insertTC.run(jsCodeId, 'Delayed invoke', 'Preserves arguments', 'Calls setTimeout and forwards args', JSON.stringify(['settimeout', 'args']), 0, 35);

  // Assessment 8: JavaScript / React Frontend MCQ
  const reactMcqId = Number(insertAssessment.run(
    'react-frontend-mcq',
    'React & Accessible UI Engineering',
    getSkill('react'),
    'mcq',
    'Intermediate',
    15,
    40,
    'Checks hooks lifecycle, reconciliation keys, controlled forms, and WCAG accessibility fundamentals.',
    'Select the best answer for each question.',
    'JavaScript', null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(reactMcqId, 'Lists & Keys', 'Why should you avoid using array index as a React key when list items can be reordered or deleted?', null,
    JSON.stringify(['Indices break JSX compilation', 'It can mismatch component state with the wrong DOM items', 'React rejects numeric keys', 'It disables CSS styling']), 1, 10,
    'Stable unique IDs let React reconcile moved or removed elements accurately.');
  insertQ.run(reactMcqId, 'Hooks', 'What does returning a cleanup function from useEffect accomplish?', null,
    JSON.stringify(['Cancels subscriptions or timers before re-run or unmount', 'Forces immediate synchronous re-render', 'Prevents initial mount', 'Caches state to disk']), 0, 10,
    'Cleanups prevent memory leaks and stale event listeners.');
  insertQ.run(reactMcqId, 'Accessibility', 'What minimum contrast ratio does WCAG AA specify for normal-sized body text?', null,
    JSON.stringify(['2.0:1', '3.0:1', '4.5:1', '10.0:1']), 2, 10,
    'WCAG AA mandates 4.5:1 for normal text and 3:1 for large display text.');
  insertQ.run(reactMcqId, 'Forms', 'In a controlled React input, the source of truth for the input value is:', null,
    JSON.stringify(['React component state', 'Browser history', 'CSS pseudo-class', 'The window object']), 0, 10,
    'Controlled inputs bind value to state and update it via onChange.');

  // Assessment 9: Cybersecurity MCQ
  const secMcqId = Number(insertAssessment.run(
    'cybersecurity-owasp-mcq',
    'Application Security & OWASP Essentials',
    getSkill('cybersecurity'),
    'mcq',
    'Intermediate',
    20,
    40,
    'Evaluates safe password storage, authorization checks, XSS mitigation, and API secret handling.',
    'Select the strongest defensive practice for each scenario.',
    null, null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(secMcqId, 'Authentication', 'Which algorithm family is designed specifically for hashing user passwords safely?', null,
    JSON.stringify(['MD5', 'SHA-1', 'scrypt / bcrypt / Argon2', 'Base64']), 2, 10,
    'Memory-hard adaptive KDFs like Argon2, scrypt, and bcrypt resist brute-force attacks.');
  insertQ.run(secMcqId, 'Access Control', 'Where must role-based authorization checks be enforced?', null,
    JSON.stringify(['Only by hiding buttons in the frontend', 'On the server before reading or modifying data', 'Inside CSS classes', 'In the HTML title']), 1, 10,
    'UI hiding is cosmetic; real authorization must always be enforced server-side.');
  insertQ.run(secMcqId, 'XSS', 'Why is inserting untrusted user text via innerHTML dangerous?', null,
    JSON.stringify(['It slows down flexbox', 'It enables Cross-Site Scripting (XSS) execution', 'It breaks UTF-8 characters', 'It disables HTTPS']), 1, 10,
    'Framework escaping and textContent prevent injected scripts from executing.');
  insertQ.run(secMcqId, 'Secrets', 'Where should private API keys (like Gemini API credentials) be stored?', null,
    JSON.stringify(['Frontend JavaScript bundle', 'Server-side environment variables only', 'Public GitHub README', 'Browser localStorage']), 1, 10,
    'Server-side environment variables prevent exposing secrets to browsers.');

  // Assessment 10: C++ Systems & STL MCQ
  const cppMcqId = Number(insertAssessment.run(
    'cpp-core-mcq',
    'C++ Systems & STL Competency',
    getSkill('cpp'),
    'mcq',
    'Intermediate',
    20,
    40,
    'Covers pointers, RAII, smart pointers, STL containers, and memory safety in modern C++.',
    'Answer each question carefully.',
    'C++', null, null, '[]', '[]', null
  ).lastInsertRowid);

  insertQ.run(cppMcqId, 'Memory Safety', 'Which smart pointer expresses exclusive ownership of a heap-allocated object?', null,
    JSON.stringify(['std::unique_ptr', 'std::shared_ptr', 'std::weak_ptr', 'raw void*']), 0, 10,
    'std::unique_ptr enforces unique ownership and automatically frees memory when out of scope.');
  insertQ.run(cppMcqId, 'STL', 'Which STL container keeps elements sorted automatically with O(log n) lookup?', null,
    JSON.stringify(['std::vector', 'std::map', 'std::unordered_map', 'std::queue']), 1, 10,
    'std::map is typically implemented as a balanced red-black tree.');
  insertQ.run(cppMcqId, 'RAII', 'What does RAII ensure in C++?', null,
    JSON.stringify(['Resources are tied to object lifetime and released in destructors', 'All variables become global', 'Garbage collection runs hourly', 'Pointers never accept const']), 0, 10,
    'RAII guarantees deterministic cleanup even when exceptions occur.');
  insertQ.run(cppMcqId, 'Const Correctness', 'Passing a large std::vector as `const std::vector<int>&` avoids:', null,
    JSON.stringify(['Deep copying the entire vector while forbidding mutation', 'Bounds checking', 'Calling the constructor', 'Template instantiation']), 0, 10,
    'Const reference passing avoids expensive copies and prevents unintended modification.');

  // 8. Seed Realistic Assessment Results, Competencies & Evidence (DIPEX Demo)
  const insertSub = db.prepare(`
    INSERT INTO submissions (assessment_id, student_id, answers_json, submitted_code, language, status, started_at, submitted_at)
    VALUES (?, ?, ?, ?, ?, 'evaluated', datetime('now', ?), datetime('now', ?))
  `);
  const insertResult = db.prepare(`
    INSERT INTO assessment_results (
      submission_id, assessment_id, student_id, skill_id, score, max_marks, percentage, accuracy,
      difficulty, evidence_type, topic_breakdown_json, question_feedback_json, test_results_json,
      passed_tests, total_tests, strengths_json, improvements_json, evaluation_mode, evaluated_at, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?, ?, ?, datetime('now', ?), 1)
  `);
  const insertComp = db.prepare(`
    INSERT INTO competency_records (
      student_id, skill_id, score, assessed_level, verification_status, methodology,
      evidence_count, topic_breakdown_json, last_difficulty, last_assessed_at, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), 1)
  `);
  const insertEvidence = db.prepare(`
    INSERT INTO skill_evidence (
      student_id, skill_id, evidence_type, ref_id, title, summary, score_display, url, file_name, verification_label, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  function seedAssessmentRecord(opts: {
    studentId: number;
    assessmentId: number;
    skillSlug: string;
    score: number;
    maxMarks: number;
    difficulty: string;
    evidenceType: 'assessment' | 'coding' | 'debugging' | 'practical';
    topics: Array<{ topic: string; score: number; maxMarks: number; percentage: number }>;
    strengths: string[];
    improvements: string[];
    passedTests?: number;
    totalTests?: number;
    title: string;
    daysAgo: string;
    evalMode?: string;
  }) {
    const pct = Math.round((opts.score / opts.maxMarks) * 1000) / 10;
    const subId = Number(insertSub.run(opts.assessmentId, opts.studentId, '{}', null, null, opts.daysAgo, opts.daysAgo).lastInsertRowid);
    const resId = Number(insertResult.run(
      subId, opts.assessmentId, opts.studentId, getSkill(opts.skillSlug),
      opts.score, opts.maxMarks, pct, pct, opts.difficulty, opts.evidenceType,
      JSON.stringify(opts.topics), opts.passedTests ?? 0, opts.totalTests ?? 0,
      JSON.stringify(opts.strengths), JSON.stringify(opts.improvements),
      opts.evalMode ?? 'deterministic', opts.daysAgo
    ).lastInsertRowid);

    insertEvidence.run(
      opts.studentId, getSkill(opts.skillSlug), opts.evidenceType, resId,
      opts.title, `Scored ${opts.score}/${opts.maxMarks} (${pct}%) under SkillProof ${opts.evidenceType} rubric.`,
      `${pct}%`, null, null, 'Assessed via Rubric', opts.daysAgo
    );
  }

  // Aarav's realistic scores matching the prompt example (Python 85, C++ 72, SQL 55, Problem Solving 48)
  seedAssessmentRecord({
    studentId: aaravId, assessmentId: pyMcqId, skillSlug: 'python', score: 42.5, maxMarks: 50,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'Python Core Competency Assessment',
    daysAgo: '-18 days',
    topics: [
      { topic: 'Basics', score: 9, maxMarks: 10, percentage: 90 },
      { topic: 'Loops & Functions', score: 8.5, maxMarks: 10, percentage: 85 },
      { topic: 'Lists & Dictionaries', score: 17, maxMarks: 20, percentage: 85 },
      { topic: 'Problem Solving', score: 8, maxMarks: 10, percentage: 80 },
    ],
    strengths: ['Basics (90%)', 'Loops & Functions (85%)', 'Lists & Dictionaries (85%)'],
    improvements: ['Complex edge-case decomposition'],
  });
  seedAssessmentRecord({
    studentId: aaravId, assessmentId: pyCodeId, skillSlug: 'python', score: 85, maxMarks: 100,
    difficulty: 'Intermediate', evidenceType: 'coding', title: 'Coding: Optimal Two-Sum Pair Finder',
    daysAgo: '-12 days', passedTests: 3, totalTests: 4, evalMode: 'simulated_sandbox',
    topics: [{ topic: 'Hash Map Lookup', score: 85, maxMarks: 100, percentage: 85 }],
    strengths: ['O(n) dictionary lookup', 'Clean function signature'],
    improvements: ['Empty / missing pair edge case'],
  });
  seedAssessmentRecord({
    studentId: aaravId, assessmentId: cppMcqId, skillSlug: 'cpp', score: 29, maxMarks: 40,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'C++ Systems & STL Competency',
    daysAgo: '-9 days',
    topics: [
      { topic: 'Memory Safety', score: 8, maxMarks: 10, percentage: 80 },
      { topic: 'STL', score: 7, maxMarks: 10, percentage: 70 },
      { topic: 'RAII', score: 7, maxMarks: 10, percentage: 70 },
      { topic: 'Const Correctness', score: 7, maxMarks: 10, percentage: 70 },
    ],
    strengths: ['Memory Safety (80%)'],
    improvements: ['STL container trade-offs (70%)', 'Const correctness'],
  });
  seedAssessmentRecord({
    studentId: aaravId, assessmentId: sqlMcqId, skillSlug: 'sql', score: 27.5, maxMarks: 50,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'SQL Querying & Relational Design',
    daysAgo: '-5 days',
    topics: [
      { topic: 'Joins', score: 7, maxMarks: 10, percentage: 70 },
      { topic: 'Aggregation', score: 5, maxMarks: 10, percentage: 50 },
      { topic: 'Window Functions', score: 4, maxMarks: 10, percentage: 40 },
      { topic: 'Indexing', score: 5.5, maxMarks: 10, percentage: 55 },
      { topic: 'Security', score: 6, maxMarks: 10, percentage: 60 },
    ],
    strengths: ['Joins (70%)'],
    improvements: ['Window Functions (40%)', 'Aggregation & HAVING (50%)'],
  });
  seedAssessmentRecord({
    studentId: aaravId, assessmentId: pyDebugId, skillSlug: 'problem-solving', score: 48, maxMarks: 100,
    difficulty: 'Beginner', evidenceType: 'debugging', title: 'Debugging: Fix Division & Off-by-One Bugs',
    daysAgo: '-2 days', passedTests: 2, totalTests: 3, evalMode: 'simulated_sandbox',
    topics: [{ topic: 'Boundary & Division Logic', score: 48, maxMarks: 100, percentage: 48 }],
    strengths: ['Identified off-by-one loop'],
    improvements: ['ZeroDivisionError guard on empty inputs'],
  });

  // Aarav Competency Records (clearly reflecting Verified vs Assessed vs Self-Declared)
  insertComp.run(aaravId, getSkill('python'), 85, 'Advanced', 'verified',
    'Verified via 2 scored evaluations (MCQ + Coding challenge) and 1 mapped project under SkillProof rubric.', 3,
    JSON.stringify([
      { topic: 'Basics', score: 90, maxMarks: 100, percentage: 90 },
      { topic: 'Loops & Functions', score: 85, maxMarks: 100, percentage: 85 },
      { topic: 'Lists & Dictionaries', score: 82, maxMarks: 100, percentage: 82 },
      { topic: 'Problem Solving', score: 80, maxMarks: 100, percentage: 80 },
    ]), 'Intermediate', '-12 days');
  insertComp.run(aaravId, getSkill('cpp'), 72, 'Proficient', 'assessed',
    'Assessed via 1 timed MCQ evaluation. Submit a mapped C++ project or second evaluation to achieve Verified status.', 1,
    JSON.stringify([
      { topic: 'Memory Safety', score: 80, maxMarks: 100, percentage: 80 },
      { topic: 'STL', score: 70, maxMarks: 100, percentage: 70 },
      { topic: 'RAII', score: 70, maxMarks: 100, percentage: 70 },
    ]), 'Intermediate', '-9 days');
  insertComp.run(aaravId, getSkill('sql'), 55, 'Developing', 'assessed',
    'Assessed via 1 timed MCQ evaluation. Window functions and indexing require focused practice.', 1,
    JSON.stringify([
      { topic: 'Joins', score: 70, maxMarks: 100, percentage: 70 },
      { topic: 'Aggregation', score: 50, maxMarks: 100, percentage: 50 },
      { topic: 'Window Functions', score: 40, maxMarks: 100, percentage: 40 },
    ]), 'Intermediate', '-5 days');
  insertComp.run(aaravId, getSkill('problem-solving'), 48, 'Foundational', 'assessed',
    'Assessed via 1 debugging challenge. Boundary checks and defensive guards need improvement.', 1,
    JSON.stringify([{ topic: 'Debugging & Edge Cases', score: 48, maxMarks: 100, percentage: 48 }]), 'Beginner', '-2 days');
  insertComp.run(aaravId, getSkill('machine-learning'), null, 'Self-Declared', 'self_declared',
    'Self-declared on student profile; no scored assessment recorded yet.', 0, '[]', null, null);

  // Other students' seeded competencies so College Admin & Employer dashboards are genuinely rich
  seedAssessmentRecord({
    studentId: meeraId, assessmentId: pyMcqId, skillSlug: 'python', score: 45, maxMarks: 50,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'Python Core Competency Assessment',
    daysAgo: '-14 days', topics: [{ topic: 'Core Python', score: 45, maxMarks: 50, percentage: 90 }],
    strengths: ['Hash maps & comprehensions'], improvements: ['Keep exploring async'],
  });
  seedAssessmentRecord({
    studentId: meeraId, assessmentId: sqlMcqId, skillSlug: 'sql', score: 44, maxMarks: 50,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'SQL Querying & Relational Design',
    daysAgo: '-10 days', topics: [{ topic: 'Window Functions & Joins', score: 44, maxMarks: 50, percentage: 88 }],
    strengths: ['Window functions (95%)'], improvements: ['Write-heavy indexing trade-offs'],
  });
  seedAssessmentRecord({
    studentId: meeraId, assessmentId: mlMcqId, skillSlug: 'machine-learning', score: 41, maxMarks: 50,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'Machine Learning Foundations',
    daysAgo: '-6 days', topics: [{ topic: 'Evaluation & Hygiene', score: 41, maxMarks: 50, percentage: 82 }],
    strengths: ['Data leakage awareness', 'F1-score selection'], improvements: ['Regularization tuning'],
  });
  insertComp.run(meeraId, getSkill('python'), 90, 'Advanced', 'verified', 'Verified via Python assessment + analytics project.', 2, '[]', 'Intermediate', '-14 days');
  insertComp.run(meeraId, getSkill('sql'), 88, 'Advanced', 'verified', 'Verified via SQL assessment + cohort project.', 2, '[]', 'Intermediate', '-10 days');
  insertComp.run(meeraId, getSkill('machine-learning'), 82, 'Proficient', 'verified', 'Verified via ML assessment + capstone evidence.', 2, '[]', 'Intermediate', '-6 days');
  insertComp.run(meeraId, getSkill('statistics'), 79, 'Proficient', 'assessed', 'Assessed via departmental statistics benchmark.', 1, '[]', 'Intermediate', '-8 days');
  insertComp.run(meeraId, getSkill('mathematics'), 76, 'Proficient', 'assessed', 'Assessed via linear algebra quiz.', 1, '[]', 'Intermediate', '-7 days');

  // Vikram (Full Stack)
  seedAssessmentRecord({
    studentId: vikramId, assessmentId: reactMcqId, skillSlug: 'react', score: 34, maxMarks: 40,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'React & Accessible UI Engineering',
    daysAgo: '-11 days', topics: [{ topic: 'Hooks & Accessibility', score: 34, maxMarks: 40, percentage: 85 }],
    strengths: ['Hooks lifecycle', 'WCAG AA contrast'], improvements: ['Memoization'],
  });
  seedAssessmentRecord({
    studentId: vikramId, assessmentId: jsCodeId, skillSlug: 'javascript', score: 78, maxMarks: 100,
    difficulty: 'Intermediate', evidenceType: 'practical', title: 'Practical Task: Rate-Limited Debounce Utility',
    daysAgo: '-7 days', passedTests: 2, totalTests: 3, evalMode: 'simulated_sandbox',
    topics: [{ topic: 'Closures & Timers', score: 78, maxMarks: 100, percentage: 78 }],
    strengths: ['Closure state'], improvements: ['Argument forwarding'],
  });
  insertComp.run(vikramId, getSkill('react'), 85, 'Advanced', 'verified', 'Verified via React assessment + web app project.', 2, '[]', 'Intermediate', '-11 days');
  insertComp.run(vikramId, getSkill('javascript'), 78, 'Proficient', 'verified', 'Verified via practical debounce task + React project.', 2, '[]', 'Intermediate', '-7 days');
  insertComp.run(vikramId, getSkill('sql'), 64, 'Developing', 'assessed', 'Assessed via SQL baseline check.', 1, '[]', 'Beginner', '-13 days');
  insertComp.run(vikramId, getSkill('backend-apis'), 74, 'Proficient', 'assessed', 'Assessed via REST API design rubric.', 1, '[]', 'Intermediate', '-9 days');

  // Sneha (Cybersecurity)
  seedAssessmentRecord({
    studentId: snehaId, assessmentId: secMcqId, skillSlug: 'cybersecurity', score: 36, maxMarks: 40,
    difficulty: 'Intermediate', evidenceType: 'assessment', title: 'Application Security & OWASP Essentials',
    daysAgo: '-8 days', topics: [{ topic: 'OWASP & Auth', score: 36, maxMarks: 40, percentage: 90 }],
    strengths: ['Password hashing', 'Server-side RBAC'], improvements: ['CSP policies'],
  });
  insertComp.run(snehaId, getSkill('cybersecurity'), 90, 'Advanced', 'verified', 'Verified via OWASP assessment + audit project.', 2, '[]', 'Intermediate', '-8 days');
  insertComp.run(snehaId, getSkill('python'), 74, 'Proficient', 'assessed', 'Assessed via Python scripting quiz.', 1, '[]', 'Intermediate', '-10 days');

  // Karan (Private profile)
  insertComp.run(karanId, getSkill('cpp'), 58, 'Developing', 'assessed', 'Assessed via baseline C++ check.', 1, '[]', 'Beginner', '-4 days');

  // 9. Projects & Advisory Review
  const aaravProjId = Number(db.prepare(`
    INSERT INTO projects (student_id, title, description, technologies_json, github_url, live_url, skills_json, file_name, documentation_notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'reviewed')
  `).run(
    aaravId,
    'Campus Attendance Anomaly Detector (Demo)',
    'Python script and lightweight web dashboard that flags irregular lab attendance patterns and summarizes weekly department participation with CSV export.',
    JSON.stringify(['Python', 'Pandas', 'SQLite', 'Scikit-learn']),
    'https://github.com/aarav-demo/attendance-anomaly',
    'https://attendance-demo.example.com',
    JSON.stringify(['Python', 'SQL', 'Machine Learning']),
    'architecture-overview.pdf',
    'Includes README setup guide, schema diagram, sample anonymized CSV dataset, and unit tests for parser edge cases.'
  ).lastInsertRowid);

  insertEvidence.run(aaravId, getSkill('python'), 'project', aaravProjId,
    'Campus Attendance Anomaly Detector (Demo)', 'Mapped project submission demonstrating Python data parsing and anomaly scoring.',
    'Project Linked', 'https://github.com/aarav-demo/attendance-anomaly', 'architecture-overview.pdf', 'Evidence Submitted', '-10 days');

  db.prepare(`
    INSERT INTO project_reviews (
      project_id, rubric_scores_json, overall_score, strengths_json, improvements_json,
      missing_docs_json, demonstrated_skills_json, next_steps_json, review_note, is_advisory, model_used
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'demo-seed-rubric')
  `).run(
    aaravProjId,
    JSON.stringify({ relevance: 88, functionality: 82, technicalImplementation: 78, problemSolving: 80, documentation: 84, demonstratedCompetencies: 81 }),
    82.2,
    JSON.stringify(['Clear practical problem relevant to college administration', 'Well-documented setup notes with anonymized sample data']),
    JSON.stringify(['Add cross-validation metrics to justify threshold choices', 'Document SQL query indexing strategy for larger semesters']),
    JSON.stringify(['API error response specification', 'Model evaluation benchmark table']),
    JSON.stringify(['Python', 'SQL', 'Data Cleaning']),
    JSON.stringify(['Add automated pytest checks for missing CSV columns', 'Benchmark against a baseline moving-average detector']),
    'Advisory sample review based solely on submitted project metadata. External repository code was not inspected.'
  );

  const meeraProjId = Number(db.prepare(`
    INSERT INTO projects (student_id, title, description, technologies_json, github_url, live_url, skills_json, documentation_notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')
  `).run(
    meeraId,
    'Cohort Placement Retention Forecast (Demo)',
    'End-to-end statistical analysis correlating lab assessment trajectories with interview readiness benchmarks using SQL window queries and logistic regression.',
    JSON.stringify(['Python', 'SQL', 'Scikit-learn', 'Matplotlib']),
    'https://github.com/meera-demo/cohort-retention',
    'https://cohort-demo.example.com',
    JSON.stringify(['Python', 'SQL', 'Machine Learning', 'Statistics']),
    'Complete methodology report with feature correlation matrix and ethical bias notes.'
  ).lastInsertRowid);
  insertEvidence.run(meeraId, getSkill('sql'), 'project', meeraProjId,
    'Cohort Placement Retention Forecast (Demo)', 'SQL window query cohort pipeline.', 'Project Linked',
    'https://github.com/meera-demo/cohort-retention', null, 'Evidence Submitted', '-8 days');
  insertEvidence.run(meeraId, getSkill('machine-learning'), 'project', meeraProjId,
    'Cohort Placement Retention Forecast (Demo)', 'Logistic regression evaluation pipeline.', 'Project Linked',
    'https://github.com/meera-demo/cohort-retention', null, 'Evidence Submitted', '-8 days');

  const vikramProjId = Number(db.prepare(`
    INSERT INTO projects (student_id, title, description, technologies_json, github_url, live_url, skills_json, documentation_notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')
  `).run(
    vikramId,
    'Accessible Lab Equipment Booking Portal (Demo)',
    'Full-stack React and Express portal allowing engineering departments to schedule oscilloscope and compute lab slots with conflict prevention.',
    JSON.stringify(['React', 'TypeScript', 'Node.js', 'SQLite']),
    'https://github.com/vikram-demo/lab-booking',
    '',
    JSON.stringify(['Frontend & React', 'JavaScript', 'Backend & APIs', 'SQL']),
    'Includes ERD diagram and keyboard accessibility checklist.'
  ).lastInsertRowid);
  insertEvidence.run(vikramId, getSkill('react'), 'project', vikramProjId,
    'Accessible Lab Equipment Booking Portal (Demo)', 'Accessible booking frontend.', 'Project Linked',
    'https://github.com/vikram-demo/lab-booking', null, 'Evidence Submitted', '-6 days');

  const snehaProjId = Number(db.prepare(`
    INSERT INTO projects (student_id, title, description, technologies_json, github_url, live_url, skills_json, documentation_notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')
  `).run(
    snehaId,
    'OWASP API Security Checklist & Log Auditor (Demo)',
    'Python utility parsing structured HTTP logs to detect brute-force attempts and suspicious parameter injection payloads.',
    JSON.stringify(['Python', 'Regex', 'Security Auditing']),
    'https://github.com/sneha-demo/api-log-auditor',
    '',
    JSON.stringify(['Cybersecurity', 'Python']),
    'Documents false-positive reduction rules and mitigation guidance.'
  ).lastInsertRowid);
  insertEvidence.run(snehaId, getSkill('cybersecurity'), 'project', snehaProjId,
    'OWASP API Security Checklist & Log Auditor (Demo)', 'Defensive log auditor project.', 'Project Linked',
    'https://github.com/sneha-demo/api-log-auditor', null, 'Evidence Submitted', '-5 days');

  // 10. Certificates (strictly labeled as external evidence submitted, not assessed!)
  const certId = Number(db.prepare(`
    INSERT INTO certificates (student_id, skill_id, title, issuer, issue_date, credential_url, file_name, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    aaravId,
    getSkill('python'),
    'Scientific Computing with Python (Demo Certificate)',
    'Open Engineering Academy',
    '2026-08-14',
    'https://credentials.example.edu/python-cert',
    'python-certificate.pdf',
    'Supporting credential paired with practical SkillProof assessments.'
  ).lastInsertRowid);
  insertEvidence.run(aaravId, getSkill('python'), 'certificate', certId,
    'Scientific Computing with Python (Demo Certificate)', 'External certificate uploaded by student (supporting evidence).',
    'Uploaded', 'https://credentials.example.edu/python-cert', 'python-certificate.pdf', 'Evidence Submitted', '-20 days');

  // 11. Active QR Verification Links
  db.prepare(`INSERT INTO verification_links (student_id, token, is_active, view_count) VALUES (?, ?, 1, 14)`)
    .run(aaravId, generateVerificationToken());
  db.prepare(`INSERT INTO verification_links (student_id, token, is_active, view_count) VALUES (?, ?, 1, 27)`)
    .run(meeraId, generateVerificationToken());
  db.prepare(`INSERT INTO verification_links (student_id, token, is_active, view_count) VALUES (?, ?, 1, 9)`)
    .run(vikramId, generateVerificationToken());
  db.prepare(`INSERT INTO verification_links (student_id, token, is_active, view_count) VALUES (?, ?, 1, 6)`)
    .run(snehaId, generateVerificationToken());

  // 12. Assigned Assessments by College Admin
  db.prepare(`
    INSERT INTO assigned_assessments (assessment_id, college_id, assigned_by, branch_filter, due_date, notes)
    VALUES (?, ?, ?, 'All', '2027-01-15', 'Mandatory DIPEX pre-evaluation competency check.')
  `).run(mlMcqId, collegeId, adminUserId);
  db.prepare(`
    INSERT INTO assigned_assessments (assessment_id, college_id, assigned_by, branch_filter, due_date, notes)
    VALUES (?, ?, ?, 'Computer Engineering', '2027-01-20', 'Complete before campus placement readiness review.')
  `).run(dsaMcqId, collegeId, adminUserId);

  // 13. Sample Learning Roadmap for Aarav
  const roadmapId = Number(db.prepare(`
    INSERT INTO learning_roadmaps (student_id, career_id, title)
    VALUES (?, ?, ?)
  `).run(aaravId, getCareer('ai-ml-engineer'), 'AI/ML Readiness Sprint — 4-Week Plan (Demo)').lastInsertRowid);

  const insertTask = db.prepare(`
    INSERT INTO roadmap_tasks (roadmap_id, student_id, week_number, title, description, category, skill_name, daily_activity, status, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(roadmapId, aaravId, 1, 'Complete Machine Learning Foundations Assessment',
    'Establish a verified baseline score instead of keeping ML as self-declared.', 'milestone', 'Machine Learning',
    'Review bias-variance, F1-score, and cross-validation for 30 min/day.', 'todo', 1);
  insertTask.run(roadmapId, aaravId, 1, 'Practice SQL Window Functions & HAVING',
    'Close the gap from 55% to the 65% target by solving grouped ranking queries.', 'practice', 'SQL',
    'Write 3 SQL aggregation queries daily using ROW_NUMBER and DENSE_RANK.', 'in_progress', 2);
  insertTask.run(roadmapId, aaravId, 2, 'Retry Debugging Edge-Case Challenge',
    'Address empty-input ZeroDivisionError guards flagged in your 48% debugging result.', 'coding', 'Problem Solving',
    'Spend 20 min checking boundary conditions before running code.', 'todo', 3);
  insertTask.run(roadmapId, aaravId, 2, 'Complete Python Two-Sum Reference Review',
    'Verify all 4 test cases pass with explicit empty-pair handling.', 'coding', 'Python',
    'Re-implement one hash-map problem cleanly from scratch.', 'completed', 4);
  insertTask.run(roadmapId, aaravId, 3, 'Review Linear Algebra & Gradient Intuition',
    'Build mathematical readiness required for AI/ML Engineer competency target (70%).', 'study', 'Mathematics',
    'Work through dot products, matrices, and eigenvalues with Python examples.', 'todo', 5);
  insertTask.run(roadmapId, aaravId, 4, 'Add Evaluation Benchmarks to Attendance Project',
    'Implement precision/recall reporting and document schema indexing choices.', 'project', 'Machine Learning',
    'Update README and upload revised project report for review.', 'todo', 6);

  // 14. Seed Sample Employer Shortlist
  db.prepare(`
    INSERT INTO shortlisted_candidates (employer_id, student_id, status, notes)
    VALUES (?, ?, 'shortlisted', 'Strong verified SQL (88%) and Python (90%) evidence with clear statistical capstone.')
  `).run(employerId, meeraId);

  // 15. Seed Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type, is_read, action_view)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(studentAaravUserId, 'New assessment assigned by college',
    'Dr. Arvind Deshmukh assigned "Machine Learning Foundations" due Jan 15, 2027.', 'assignment', 0, 'assessments');
  insertNotif.run(studentAaravUserId, 'Advisory project review available',
    'Your project "Campus Attendance Anomaly Detector (Demo)" received a structured rubric review (82.2/100 advisory).', 'project', 0, 'projects');
  insertNotif.run(studentAaravUserId, 'Debugging evaluation completed',
    'You scored 48/100 on "Fix Division & Off-by-One Bugs". Check your improvement roadmap.', 'result', 1, 'roadmap');
  insertNotif.run(adminUserId, 'Cohort participation milestone',
    '4 of 5 registered demo students have completed at least one verified or assessed evaluation.', 'analytics', 0, 'analytics');
  insertNotif.run(employerUserId, 'New discoverable verified talent',
    '4 students opted into employer discovery with verified practical competency portfolios.', 'candidate', 0, 'candidates');
}

// Keep unused import check satisfied cleanly
export const _unusedRef = scoreToLevel;
