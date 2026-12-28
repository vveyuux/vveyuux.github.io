export const projects = [
  {
    id: 'bill',
    title: 'Electric Bill Calculator',
    year: 2024,
    stack: 'Next.js / TypeScript',
    description:
      'Two households in my girlfriend’s family share one electricity bill. We built a calculator that uses both meter readings to split the charges, including service fees and VAT.',
    image: 'Thai electricity calculator',
    repo: 'rynlapat/electric-bill-calculator',
  },
  {
    id: 'medicine',
    title: 'Medicine Identification',
    year: 2024,
    stack: 'MATLAB / Machine learning',
    description:
      'For my undergraduate project, I trained a model to recognize pills from a photo. I used MATLAB to isolate each pill, classify it and present the information as text and audio.',
    image: 'Pill segmentation and feature analysis',
  },
  {
    id: 'chatbot',
    title: 'Emotion Detection Chatbot',
    year: 2022,
    stack: 'Python / TensorFlow',
    description:
      'I built a desktop chatbot that reads the emotional tone of a message and adapts its reply. It uses NLTK to process the text and TensorFlow to classify the emotion.',
    image: 'Chatbot conversation in Tkinter',
    repo: 'vveyuux/chatbot-ai-project',
  },
];

export const archive = [
  ...projects,
  {
    title: 'Todo List Web App',
    year: 2023,
    stack: 'JavaScript / MongoDB',
    repo: 'vveyuux/todo-list-web-app',
  },
  { title: 'Simon Game', year: 2023, stack: 'HTML / CSS / JavaScript', repo: 'vveyuux/simon-game' },
  { title: 'Dice Game', year: 2023, stack: 'HTML / CSS / JavaScript', repo: 'vveyuux/dice-game' },
].sort((a, b) => b.year - a.year);
