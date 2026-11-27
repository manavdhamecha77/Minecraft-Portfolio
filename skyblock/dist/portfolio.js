const skills = [
  'TypeScript','JavaScript','React','NextJS','Tailwind CSS','Prisma','Supabase','Firebase','PostgreSQL','MySQL',
  'Redis','SQLite','Tanstack Query','Docker','Vercel','Elysia.js','Woo Commerce','Notion','Figma','WordPress',
  'Python','Numpy','Pandas','Matplotlib','Tensorflow','Jupyter Notebooks','Git','GitHub','VSCode','Postman',
  'Npm','Linux','Windows','HTML','CSS','Bash','Latex','C','C++','PHP'
];
const projects = [
  ['Prometheus','AI-powered intelligence platform for smart energy grid management.','NextJS, TypeScript, Python, Pytorch, Ollama, Qwen2.5:3b, MCP, Docker, SQLite','https://github.com/Purv-Kabaria/Prometheus-Adani'],
  ['Incognito Chat','Ephemeral private self-destructive chat rooms.','NextJS, React, TypeScript, Tailwind CSS, Elysia.js, Upstash Redis, Upstash Realtime, Zod','https://github.com/manavdhamecha77/Incognito-Chat','https://incognito-chat-iota.vercel.app/'],
  ['Market Microstructure','HFT crypto analytics with AI-based market surveillance.','Python, FastAPI, C++, AWS, timescaledb, Docker, DeepLOB CNN Model, Postgresql, gRPC','https://github.com/Arshad-13/genesis2025','https://trading-hub.live/'],
  ['DayFlow-HRMS','An enterprise HRMS platform for modern teams.','NextJS, TypeScript, Tailwind CSS, Prisma ORM, Postgresql, JWT, Nodemailer, PDFkit','https://github.com/aayush-decoder/DayFlow-HRMS','https://day-flow-hrms.vercel.app/'],
  ['Craft Connect','AI-powered marketplace platform.','NextJS, TypeScript, Tailwind CSS, Firebase Auth, Firestore, Gemini 2.0 Flash API','https://github.com/manavdhamecha77/Craft-Connect','https://craft-connect-ruby.vercel.app/'],
  ['Trendora','Fashion, reimagined for the internet.','NextJS, JavaScript, Firebase, Leffa Model, Razorpay API, Readyplayerme API, Gemini 2.0 Flash','https://github.com/GAURAVSVNIT/Namaste.dev','https://namaste-dev.vercel.app/'],
  ['DineEase','Hotel management system built with Django.','Python, Django, HTML, Tailwind CSS, SQLite, Render','https://github.com/manavdhamecha77/Hotel-Management','https://dineease-3ky2.onrender.com/']
];
const certificates = [
  ['Web Wonders 3.0 Winner','Nexus NIT Surat','https://certificate.givemycertificate.com/c/943fb066-852f-45d4-b302-f4860cea273a'],
  ['Python Essentials','Cisco Networking Academy','https://www.credly.com/badges/94ef0ac6-3d2e-4d67-a1d0-91c6ebe0820d'],
  ['Introduction to Cybersecurity','Cisco Networking Academy','https://www.credly.com/badges/c89f139a-dcdc-4b90-9083-08537cdb1c2c']
];
const achievements = [
  ['PowerMind Hackathon 2026 Winner','Winner of PowerMind 2026, organized by Adani Group & CDC at NIT Surat, competing against 180+ participants.'],
  ['Echelon 2026 Winner','Winner of Echelon 2026, a national 24-hour hackathon organized by ISEA & ACM at NIT Surat, competing against 40+ teams.'],
  ['AACL-IJCNLP 2025 (Grammatical Error Correction)','Co-authored a research paper on Multilingual Grammatical Error Correction in Indic languages at AACL-IJCNLP 2025, IIT Bombay.'],
  ['AACL-IJCNLP 2025 (Word Grouping)','Co-authored a research paper on Hindi Word Grouping for Indic NLP at AACL-IJCNLP 2025, IIT Bombay.'],
  ['Genesis 2026 Winner','Winner of Genesis 2026, organized by ACM × CEV × GDSC at NIT Surat.'],
  ['Web Wonders 3.0 Winner','Winner of Web Wonders 3.0, organized by Nexus, NIT Surat with 200+ participants.']
];
const education = [
  ['B.Tech in Artificial Intelligence','Sardar Vallabhbhai National Institute of Technology (SVNIT), Surat','2024–2028 · Surat, India · CGPA: 8.57'],
  ['Senior Secondary - PCM','L.P. Savani International School','2023–2024 · Surat, India · Class XII · CBSE · Percentage: 94.8%'],
  ['Secondary','L.P. Savani International School','2021–2022 · Surat, India · Class X · CBSE · Percentage: 95%']
];
const experienceBullets = [
  'Built a production-grade WooCommerce shipping plugin supporting multi-delivery workflows and real-time rate computation.',
  'Automated shipment creation, tracking, and cancellation through integration with 3+ external APIs, removing manual operational dependency.',
  'Reduced checkout latency and admin handling time via bulk actions, rate comparison, and caching optimizations.'
];

function renderStation(name) {
  const content = document.querySelector('#entry');
  content.replaceChildren();
  document.querySelector('#journal-title').textContent = name;
  function add(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }
  function link(parent, label, href) {
    const anchor = add(parent, 'a', label);
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  function article(panel, title, ...lines) {
    const item = add(panel, 'article', '');
    add(item, 'h3', title);
    lines.forEach(line => add(item, 'p', line));
    return item;
  }
  function sections(groups) {
    const menu = add(content, 'nav', '');
    menu.setAttribute('aria-label', name + ' sections');
    const panel = add(content, 'section', '');
    Object.entries(groups).forEach(([label, render], index) => {
      const button = add(menu, 'button', label);
      button.onclick = () => {
        for (const other of menu.children) other.setAttribute('aria-pressed', String(other === button));
        panel.replaceChildren();
        render(panel);
      };
      if (index === 0) button.click();
      else button.setAttribute('aria-pressed', 'false');
    });
  }
  switch (name) {
    case 'Spawn':
      add(content,'p','Welcome to Manav Dhamecha’s island. Start at the oak cabin, then follow the paths to the library, project exhibition, timeline and mailbox. Approach a station and press E or tap Use.');
      break;
    case 'About me':
      sections({
        Biography: panel => article(panel,'Manav Dhamecha','I study Artificial Intelligence at SVNIT Surat. My work spans web development and Indic language research. At Fastrac, I built shipping tools for WooCommerce.'),
        Achievements: panel => achievements.forEach(entry => article(panel,...entry))
      });
      break;
    case 'Skills': {
      const list = add(content,'ul','');
      list.className = 'skills';
      skills.forEach(skill => add(list,'li',skill));
      break;
    }
    case 'Projects':
      sections({
        Projects: panel => projects.forEach(([title,description,tech,repo,live]) => {
          const item = article(panel,title,description,tech);
          link(item,'Repository',repo);
          if (live) link(item,'Live site',live);
        }),
        Certificates: panel => certificates.forEach(([title,provider,url]) => link(article(panel,title,provider+' · 2025'),'View credential',url))
      });
      break;
    case 'Experience & education':
      sections({
        Experience: panel => {
          const item = article(panel,'Software Engineer Intern','Fastrac · Internship · Remote / India','May 2025 – July 2025');
          const list = add(item,'ul','');
          experienceBullets.forEach(text => add(list,'li',text));
          add(item,'p','PHP · WooCommerce Plugin Development · REST APIs');
        },
        Education: panel => education.forEach(entry => article(panel,...entry))
      });
      break;
    case 'Contact':
      link(article(content,'Manav Dhamecha','Find my projects on GitHub.'),'GitHub · manavdhamecha77','https://github.com/manavdhamecha77');
      link(article(content,'LinkedIn','Connect with me professionally.'),'linkedin.com/in/manavdhamecha','https://www.linkedin.com/in/manavdhamecha/');
      link(article(content,'Email','Send me a message.'),'manavdhamecha77@gmail.com','mailto:manavdhamecha77@gmail.com');
      break;
  }
}
