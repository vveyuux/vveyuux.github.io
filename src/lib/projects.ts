export type Project = {
  title: string;
  year: number;
  stack: string;
  description: string;
  repo?: string;
  releases?: string;
  image?: { src: string; alt: string };
};

export const archive: Project[] = [
  {
    title: 'PushAs',
    year: 2026,
    stack: 'Svelte / Tauri / Rust',
    description:
      'I built PushAs to keep work and personal Git accounts separate. Pick an account for each repository and it works in your editor and terminal. If you commit with the wrong email, you can fix it before you push.',
    image: {
      src: '/assets/pushas.webp',
      alt: 'PushAs showing Git accounts, repositories and commits made with the wrong account in orange',
    },
    repo: 'vveyuux/pushas',
    releases: 'https://github.com/vveyuux/pushas/releases/latest',
  },
  {
    title: 'Electric Bill Calculator',
    year: 2024,
    stack: 'Next.js / TypeScript',
    description:
      'Two households in my girlfriend’s family share one electricity bill. We built a calculator that uses both meter readings to split the charges, including service fees and VAT.',
    image: { src: '/assets/bill.png', alt: 'Thai electricity calculator' },
    repo: 'rynlapat/electric-bill-calculator',
  },
  {
    title: 'Medicine Identification',
    year: 2024,
    stack: 'MATLAB / Machine learning',
    description:
      'For my undergraduate project, I trained a model to recognize pills from a photo. I used MATLAB to isolate each pill, classify it and present the information as text and audio.',
    image: { src: '/assets/medicine.png', alt: 'Pill segmentation and feature analysis' },
  },
  {
    title: 'Portfolio v1',
    year: 2024,
    stack: 'React / TypeScript / Vite',
    description:
      'The first version of this site had a theme switcher, a project gallery and a separate archive. I built the pages in React and animated the transitions with Framer Motion.',
    repo: 'vveyuux/vveyuux.github.io/tree/dev',
  },
  {
    title: 'Emotion Analysis',
    year: 2023,
    stack: 'Python / NLTK / TensorFlow',
    description:
      'For my Advanced AI course, I trained a text classifier to recognize six emotions. I tracked accuracy and loss during training and tested the model on a separate set of messages.',
    repo: 'vveyuux/emotion-analysis-nlp',
  },
  {
    title: 'Simon Game',
    year: 2023,
    stack: 'JavaScript / jQuery',
    description:
      'A memory game played with four colored buttons. Each round adds one sound and color to the sequence you have to repeat.',
    image: { src: '/assets/simon.png', alt: 'Four colored buttons on the first level of Simon Game' },
    repo: 'vveyuux/simon-game',
  },
  {
    title: 'Dice Game',
    year: 2023,
    stack: 'JavaScript / HTML / CSS',
    description: 'A two-player dice game. I animated the rolls and kept score in the browser.',
    repo: 'vveyuux/dice-game',
  },
];

export const featured = archive.slice(0, 3);
