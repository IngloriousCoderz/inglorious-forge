import { defineConfig } from "vitepress"

export default defineConfig({
  title: "Inglorious Web",
  description:
    "Lightweight, predictable web framework built on pure JavaScript, entity-based state management, and lit-html",

  base: "/web/",

  sitemap: { hostname: "https://inglorious.dev/web/" },

  head: [["meta", { name: "theme-color", content: "#3c3c3c" }]],

  themeConfig: {
    logo: "/transparent.png",
    siteTitle: "Inglorious Web",

    nav: [
      { text: "What is it?", link: "/guide/what-is" },
      { text: "Guide", link: "/guide/getting-started" },
      { text: "Featured Types", link: "/featured/overview" },
      {
        text: "Learn More",
        items: [
          { text: "Core Concepts", link: "/guide/core-concepts" },
          { text: "Type Composition", link: "/advanced/type-composition" },
          { text: "Testing", link: "/advanced/testing" },
          { text: "Performance", link: "/advanced/performance" },
          { text: "SSX: Pre-rendered Sites", link: "/advanced/ssx" },
        ],
      },
      { text: "API Reference", link: "/api/reference" },
      { text: "Comparison", link: "/comparison" },
      { text: "Create App", link: "https://inglorious.dev/create-app/" },
    ],

    sidebar: {
      "/guide/": [
        {
          text: "Introduction",
          items: [
            { text: "What is it?", link: "/guide/what-is" },
            { text: "Getting Started", link: "/guide/getting-started" },
            { text: "Core Concepts", link: "/guide/core-concepts" },
            { text: "Rendering Model", link: "/guide/rendering-model" },
            { text: "Where State Lives", link: "/guide/where-state-lives" },
          ],
        },
        {
          text: "Fundamentals",
          items: [
            { text: "Installation", link: "/guide/installation" },
            { text: "Entity Render Methods", link: "/guide/entity-renders" },
            { text: "Event System", link: "/guide/event-system" },
            { text: "TypeScript", link: "/guide/typescript" },
          ],
        },
      ],
      "/featured/": [
        {
          text: "Featured Types",
          items: [
            { text: "Overview", link: "/featured/overview" },
            { text: "Analytics", link: "/featured/analytics" },
            { text: "Clock", link: "/featured/clock" },
            { text: "Form", link: "/featured/form" },
            { text: "Link Previews", link: "/featured/link-previews" },
            { text: "Place Search", link: "/featured/places" },
            { text: "Push", link: "/featured/push" },
            { text: "Router", link: "/featured/router" },
            { text: "Sign-in", link: "/featured/sign-in" },
            { text: "UI Components", link: "/featured/ui" },
          ],
        },
        {
          text: "Device",
          items: [
            { text: "Overview", link: "/featured/device" },
            { text: "AudioPlayer", link: "/featured/audio-player" },
            { text: "Biometrics", link: "/featured/biometrics" },
            { text: "Compass", link: "/featured/compass" },
            { text: "ElementSize", link: "/featured/element-size" },
            { text: "Geolocation", link: "/featured/geolocation" },
            { text: "Haptics", link: "/featured/haptics" },
            { text: "Keyboard", link: "/featured/keyboard" },
            {
              text: "Local Notifications",
              link: "/featured/local-notifications",
            },
            { text: "MediaQuery", link: "/featured/media-query" },
            { text: "NetworkStatus", link: "/featured/network-status" },
            { text: "PageVisibility", link: "/featured/page-visibility" },
            { text: "Share", link: "/featured/share" },
            { text: "Storage", link: "/featured/storage" },
          ],
        },
        {
          text: "Native App and PWA",
          items: [
            { text: "App Links", link: "/featured/app-links" },
            { text: "Back Button", link: "/featured/back-button" },
            { text: "Live Updates", link: "/featured/live-updates" },
            { text: "Native App Updates", link: "/featured/native-updates" },
            { text: "PWA Updates", link: "/featured/pwa-updates" },
            { text: "System Bars", link: "/featured/system-bars" },
          ],
        },
        {
          text: "Integration",
          items: [
            { text: "Component Libraries", link: "/featured/libraries" },
            { text: "Internationalization", link: "/featured/i18n" },
            {
              text: "AG Grid (No Adapter)",
              link: "/featured/ag-grid-no-adapter",
            },
            { text: "Maps", link: "/featured/maps" },
            { text: "Rich Text Editor", link: "/featured/rich-text-editor" },
            { text: "Web Components", link: "/featured/web-components" },
            { text: "JSX Support", link: "/featured/jsx" },
            { text: "Vue Templates", link: "/featured/vue-templates" },
          ],
        },
      ],
      "/advanced/": [
        {
          text: "Core Patterns",
          items: [
            { text: "Type Composition", link: "/advanced/type-composition" },
            { text: "Auto Create Entities", link: "/advanced/auto-create" },
          ],
        },
        {
          text: "Development",
          items: [
            { text: "Testing", link: "/advanced/testing" },
            { text: "Decorators", link: "/advanced/decorators" },
            { text: "Error Handling", link: "/advanced/error-handling" },
            { text: "Performance", link: "/advanced/performance" },
            { text: "Redux DevTools", link: "/advanced/devtools" },
          ],
        },
        {
          text: "Advanced Topics",
          items: [
            { text: "SSX: Pre-rendered Sites", link: "/advanced/ssx" },
            { text: "Engine Integration", link: "/advanced/engine" },
          ],
        },
      ],
      "/api/": [
        {
          text: "API Reference",
          items: [{ text: "Complete Reference", link: "/api/reference" }],
        },
      ],
    },

    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/IngloriousCoderz/inglorious-forge",
      },
    ],

    footer: {
      message: "Released under the MIT License.",
      copyright: "Copyright © 2024-Present Matteo Antony Mistretta",
    },
  },

  markdown: {
    lineNumbers: true,
  },
})
