import adapter from '@sveltejs/adapter-static';

export default {
  kit: {
    inlineStyleThreshold: 30000,
    paths: { relative: false },
    adapter: adapter(),
  },
};
