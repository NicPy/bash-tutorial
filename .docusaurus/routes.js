import React from 'react';
import ComponentCreator from '@docusaurus/ComponentCreator';

export default [
  {
    path: '/bash-tutorial/learn',
    component: ComponentCreator('/bash-tutorial/learn', 'a02'),
    routes: [
      {
        path: '/bash-tutorial/learn',
        component: ComponentCreator('/bash-tutorial/learn', '237'),
        routes: [
          {
            path: '/bash-tutorial/learn',
            component: ComponentCreator('/bash-tutorial/learn', '5c8'),
            routes: [
              {
                path: '/bash-tutorial/learn/advanced-bash/signals-and-pipes',
                component: ComponentCreator('/bash-tutorial/learn/advanced-bash/signals-and-pipes', 'c8a'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/advanced-bash/terminal-control',
                component: ComponentCreator('/bash-tutorial/learn/advanced-bash/terminal-control', 'dff'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/advanced-bash/test-and-brackets',
                component: ComponentCreator('/bash-tutorial/learn/advanced-bash/test-and-brackets', '844'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/advanced-bash',
                component: ComponentCreator('/bash-tutorial/learn/category/advanced-bash', '5a1'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/commands--system',
                component: ComponentCreator('/bash-tutorial/learn/category/commands--system', '753'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/customize--pitfalls',
                component: ComponentCreator('/bash-tutorial/learn/category/customize--pitfalls', 'ed6'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/data--substitution',
                component: ComponentCreator('/bash-tutorial/learn/category/data--substitution', '4a9'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/expansions--globbing',
                component: ComponentCreator('/bash-tutorial/learn/category/expansions--globbing', '602'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/formatting-dates--regex',
                component: ComponentCreator('/bash-tutorial/learn/category/formatting-dates--regex', '00f'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/real-world-scripts',
                component: ComponentCreator('/bash-tutorial/learn/category/real-world-scripts', '2d3'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/reference',
                component: ComponentCreator('/bash-tutorial/learn/category/reference', '648'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/scripting-fundamentals',
                component: ComponentCreator('/bash-tutorial/learn/category/scripting-fundamentals', 'f89'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/terminal--files',
                component: ComponentCreator('/bash-tutorial/learn/category/terminal--files', 'fab'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/category/text-processing',
                component: ComponentCreator('/bash-tutorial/learn/category/text-processing', '008'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/commands-and-system/commands-and-variables',
                component: ComponentCreator('/bash-tutorial/learn/commands-and-system/commands-and-variables', '258'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/commands-and-system/permissions',
                component: ComponentCreator('/bash-tutorial/learn/commands-and-system/permissions', 'f0c'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/commands-and-system/vim',
                component: ComponentCreator('/bash-tutorial/learn/commands-and-system/vim', '737'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/customize-and-pitfalls/customizing-shell',
                component: ComponentCreator('/bash-tutorial/learn/customize-and-pitfalls/customizing-shell', 'fe0'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/customize-and-pitfalls/forkbomb-and-debugging',
                component: ComponentCreator('/bash-tutorial/learn/customize-and-pitfalls/forkbomb-and-debugging', '071'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/customize-and-pitfalls/pitfalls',
                component: ComponentCreator('/bash-tutorial/learn/customize-and-pitfalls/pitfalls', 'ced'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/data-and-substitution/arrays',
                component: ComponentCreator('/bash-tutorial/learn/data-and-substitution/arrays', '8e2'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/data-and-substitution/case-statements',
                component: ComponentCreator('/bash-tutorial/learn/data-and-substitution/case-statements', 'f45'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/data-and-substitution/substitution',
                component: ComponentCreator('/bash-tutorial/learn/data-and-substitution/substitution', 'f92'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/expansions-and-globbing/brace-expansion',
                component: ComponentCreator('/bash-tutorial/learn/expansions-and-globbing/brace-expansion', '50d'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/expansions-and-globbing/globbing',
                component: ComponentCreator('/bash-tutorial/learn/expansions-and-globbing/globbing', '16e'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/expansions-and-globbing/parameter-expansion',
                component: ComponentCreator('/bash-tutorial/learn/expansions-and-globbing/parameter-expansion', '7cd'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/formatting-and-regex/printf-and-dates',
                component: ComponentCreator('/bash-tutorial/learn/formatting-and-regex/printf-and-dates', '45f'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/formatting-and-regex/regex-and-mapfile',
                component: ComponentCreator('/bash-tutorial/learn/formatting-and-regex/regex-and-mapfile', '560'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/intro',
                component: ComponentCreator('/bash-tutorial/learn/intro', '1a6'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/real-world-scripts/arguments-pipes-timing',
                component: ComponentCreator('/bash-tutorial/learn/real-world-scripts/arguments-pipes-timing', '661'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/real-world-scripts/sourcing-and-scope',
                component: ComponentCreator('/bash-tutorial/learn/real-world-scripts/sourcing-and-scope', '56e'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/reference/best-practices',
                component: ComponentCreator('/bash-tutorial/learn/reference/best-practices', '047'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/reference/cheatsheet',
                component: ComponentCreator('/bash-tutorial/learn/reference/cheatsheet', '4c0'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/scripting-fundamentals/conditionals',
                component: ComponentCreator('/bash-tutorial/learn/scripting-fundamentals/conditionals', '373'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/scripting-fundamentals/first-script',
                component: ComponentCreator('/bash-tutorial/learn/scripting-fundamentals/first-script', '1a6'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/scripting-fundamentals/functions',
                component: ComponentCreator('/bash-tutorial/learn/scripting-fundamentals/functions', '31c'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/scripting-fundamentals/io-redirection',
                component: ComponentCreator('/bash-tutorial/learn/scripting-fundamentals/io-redirection', '6b2'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/scripting-fundamentals/loops',
                component: ComponentCreator('/bash-tutorial/learn/scripting-fundamentals/loops', 'ed8'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/terminal-and-files/finding-and-reading',
                component: ComponentCreator('/bash-tutorial/learn/terminal-and-files/finding-and-reading', '8ea'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/terminal-and-files/terminal-basics',
                component: ComponentCreator('/bash-tutorial/learn/terminal-and-files/terminal-basics', '1b5'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/text-processing/find',
                component: ComponentCreator('/bash-tutorial/learn/text-processing/find', '4d4'),
                exact: true,
                sidebar: "tutorialSidebar"
              },
              {
                path: '/bash-tutorial/learn/text-processing/text-processing',
                component: ComponentCreator('/bash-tutorial/learn/text-processing/text-processing', '819'),
                exact: true,
                sidebar: "tutorialSidebar"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    path: '/bash-tutorial/',
    component: ComponentCreator('/bash-tutorial/', '0af'),
    exact: true
  },
  {
    path: '*',
    component: ComponentCreator('*'),
  },
];
