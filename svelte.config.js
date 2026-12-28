import adapter from '@sveltejs/adapter-static';

export default {
  kit: {
    output: { bundleStrategy: 'single' },
    inlineStyleThreshold: 20000,
    paths: { relative: false },
    adapter: adapter(),
  },
};
