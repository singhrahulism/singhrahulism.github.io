export const site = {
  name: 'Rahul Singh',
  tagline: '',
  gate: 'Hold to open',
  accent: '#ff7a3c',
  timeZone: 'Asia/Kolkata',
  place: 'IST',
  status: '',
  headline: 'The engineer you call first.',
  subtitle: 'I build apps, websites and the systems behind them, from the first idea to launch.',
  email: 'singhrahulism@gmail.com',
  socials: [
    { label: 'LinkedIn', handle: 'singhrahulism', url: 'https://linkedin.com/in/singhrahulism' },
    { label: 'GitHub', handle: 'singhrahulism', url: 'https://github.com/singhrahulism' },
  ],
  bio: [
    'I am a Founding Engineer at Neary, where I own the architecture and technical direction of a cross-platform app built with React Native and TypeScript.',
    'I work on every part of a product, from the screens people see to the systems behind them, using React, React Native and Node.js.',
    'I hold an M.Tech in Computer Science from IIT Delhi. Alongside product work, I have worked on applied AI projects in object detection and ad click prediction, published an NPM package, and mentored students as a teaching assistant.',
  ],
  lists: [
    { label: 'Experience', items: ['Neary, Founding Engineer, 2026 - Present', 'Metafic, SDE Intern, 2022 - 2023', 'Vrinkk, Founding Engineer, Jul - Nov 2022'] },
    { label: 'Education', items: ['IIT Delhi, M.Tech CSE, 2026', 'J.C. Bose UST, YMCA, B.Tech ECE, 2023'] },
    { label: 'Languages', items: ['C/C++, Python', 'JavaScript, TypeScript'] },
    { label: 'Frameworks', items: ['React, React Native, Expo', 'Redux Toolkit', 'PyTorch, scikit-learn'] },
    { label: 'Backend', items: ['Node.js, REST APIs', 'Firebase'] },
    { label: 'AI tools', items: ['LLM APIs, RAG, Vector Search', 'Copilot, Cursor, Claude Code'] },
    { label: 'Award', items: ['Departmental Award for Best Software Project, IIT Delhi'] },
  ],
};

export const projects = [
  { title: 'Neary', type: 'Mobile app', year: '2026', shape: 'pin', demo: 'nearby', color: '#4ade50', role: 'Founding Engineer', stack: ['React Native', 'TypeScript'],
    summary: 'A cross-platform mobile app, live on Google Play. I own its architecture, development and technical direction, and improved performance by 40% while cutting bugs by 35%.',
    url: 'https://play.google.com/store/apps/details?id=com.nearyindia.app&hl=en_IN' },
  { title: 'Data Exchange', type: 'Decentralized platform', year: '2025 - 2026', shape: 'knot', demo: 'exchange', color: '#4cc9f0', role: '', stack: ['RAG', 'Vector search'],
    summary: 'A decentralized data exchange platform with secure login, proposal negotiation and agreements. I added chat for each proposal and tried out RAG with vector search to help match proposals.', url: '' },
  { title: 'Object Detection', type: 'Computer vision', year: '', shape: 'hourglass', demo: 'fog', color: '#ffd23f', role: '', stack: ['PyTorch', 'Deformable DETR', 'Grounding DINO'],
    summary: 'Fine-tuned Deformable DETR on Foggy Cityscapes, starting from a 17.6% mAP baseline. Full fine-tuning cut training loss by 17% over 25 epochs, beating encoder-only and decoder-only tuning.', url: '' },
  { title: 'CTR Prediction', type: 'Machine learning', year: '', shape: 'slabs', demo: 'clicks', color: '#43aa8b', role: '', stack: ['scikit-learn'],
    summary: 'A click-through rate prediction pipeline on 40M+ ad impressions, covering feature hashing, training and batch inference. It reached a ROC-AUC of 0.725.', url: '' },
  { title: 'SVG Avatar', type: 'NPM package', year: '', shape: 'avatar', demo: 'avatar', color: '#cb3837', role: '', stack: ['React Native', 'NPM'],
    summary: 'A React Native package for customizable SVG avatars that simplifies avatar rendering in mobile apps. Published on NPM with 1K+ downloads.', url: 'https://www.npmjs.com/package/rn-svg-avatar' },
];
