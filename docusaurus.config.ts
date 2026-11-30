import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {
  cloudReleaseManifestPlugin,
  remarkCloudRelease,
  resolveCloudRelease,
} from './src/cloudRelease';

export default async function createConfig(): Promise<Config> {
  const cloudRelease = await resolveCloudRelease();

  return {
    title: 'Clipline',
    tagline: 'Documentation for Clipline',
    favicon: 'img/clipline-mark.svg',
    url: 'https://clipline-cc.github.io',
    baseUrl: '/clipline-docs/',
    organizationName: 'Clipline-CC',
    projectName: 'clipline-docs',
    deploymentBranch: 'gh-pages',
    trailingSlash: false,

    onBrokenLinks: 'throw',
    markdown: {
      hooks: {
        onBrokenMarkdownLinks: 'warn',
      },
    },

    i18n: {
      defaultLocale: 'en',
      locales: ['en'],
    },

    plugins: [() => cloudReleaseManifestPlugin(cloudRelease)],

    presets: [
      [
        'classic',
        {
          docs: {
            routeBasePath: '/',
            sidebarPath: './sidebars.ts',
            editUrl: 'https://github.com/Clipline-CC/clipline-docs/edit/main/',
            remarkPlugins: [[remarkCloudRelease, {release: cloudRelease}]],
          },
          blog: false,
          theme: {
            customCss: './src/css/custom.css',
          },
        } satisfies Preset.Options,
      ],
    ],

    themeConfig: {
      colorMode: {
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Clipline',
        logo: {
          alt: 'Clipline mark',
          src: 'img/clipline-mark.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docs',
            position: 'left',
            label: 'Docs',
          },
          {
            href: 'https://github.com/Clipline-CC/clipline-docs',
            label: 'Docs GitHub',
            position: 'right',
          },
          {
            href: 'https://github.com/dain98/clipline',
            label: 'Clipline GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Overview',
                to: '/',
              },
              {
                label: 'Install',
                to: '/desktop/install',
              },
              {
                label: 'Recording',
                to: '/desktop/recording',
              },
              {
                label: 'Review and trim',
                to: '/desktop/review-and-trim',
              },
              {
                label: 'Compatibility',
                to: '/reference/compatibility',
              },
              {
                label: 'Clipline Cloud Railway',
                to: '/clipline-cloud/railway',
              },
              {
                label: 'Clipline Cloud self hosting',
                to: '/clipline-cloud/self-hosting',
              },
              {
                label: 'Developers',
                to: '/developers/local-development',
              },
            ],
          },
          {
            title: 'Project',
            items: [
              {
                label: 'Clipline repository',
                href: 'https://github.com/dain98/clipline',
              },
              {
                label: 'Docs repository',
                href: 'https://github.com/Clipline-CC/clipline-docs',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Clipline.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    } satisfies Preset.ThemeConfig,
  };
}
