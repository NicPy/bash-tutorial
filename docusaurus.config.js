// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Bash Cheat Code',
  tagline: 'A fast, navigable guide to actually learning the Bash shell',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  // Deployed as a GitHub Pages project site: https://NicPy.github.io/bash-tutorial/
  url: 'https://NicPy.github.io',
  baseUrl: '/bash-tutorial/',
  trailingSlash: false,

  organizationName: 'NicPy',
  projectName: 'bash-tutorial',

  onBrokenLinks: 'warn',

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          routeBasePath: 'learn',
          editUrl: undefined,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/docusaurus-social-card.jpg',
      colorMode: {
        defaultMode: 'dark',
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Bash Cheat Code',
        logo: {
          alt: 'Bash Cheat Code',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'tutorialSidebar',
            position: 'left',
            label: 'Learn',
          },
          {
            to: '/learn/reference/cheatsheet',
            label: 'Cheat Sheet',
            position: 'left',
          },
          {
            href: 'https://www.youtube.com/watch?v=Sx9zG7wa4FA',
            label: 'Source Video',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Learn',
            items: [
              {label: 'Start Here', to: '/learn/intro'},
              {label: 'Cheat Sheet', to: '/learn/reference/cheatsheet'},
              {label: 'Best Practices', to: '/learn/reference/best-practices'},
            ],
          },
          {
            title: 'Original Course',
            items: [
              {label: 'Video (YouTube)', href: 'https://www.youtube.com/watch?v=Sx9zG7wa4FA'},
              {label: 'course.ysap.sh', href: 'https://course.ysap.sh/'},
            ],
          },
          {
            title: 'Reference',
            items: [
              {label: 'GNU Bash Manual', href: 'https://www.gnu.org/software/bash/manual/bash.html'},
              {label: 'ShellCheck', href: 'https://www.shellcheck.net/'},
            ],
          },
        ],
        copyright: `Built as a study guide from Dave Eddy's "Complete Bash Scripting Course." Original content © Dave Eddy (ysap.sh).`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash'],
      },
    }),
};

export default config;
