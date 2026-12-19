import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['shadcn-nuxt'],
  shadcn: { prefix: 'Ui', componentDir: './app/components/ui' },
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
  runtimeConfig: { steamApiKey: '', steamProfile: '' },
  app: {
    head: {
      title: 'SteamShelf • Biblioteca de jogos',
      htmlAttrs: { lang: 'pt-BR', 'data-type': 'software' },
      meta: [
        { name: 'description', content: 'Consulte sua biblioteca Steam, encontre jogos que nunca abriu e sorteie o próximo jogo.' },
        { name: 'theme-color', content: '#101114' },
        { name: 'page-type', content: 'software' },
        { name: 'site-kind', content: 'software' },
        { property: 'og:title', content: 'SteamShelf • Biblioteca de jogos' },
        { property: 'og:description', content: 'Filtre, sorteie e exporte seus jogos da Steam.' },
        { property: 'og:image', content: '/sunset.webp' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/mark.svg' }],
    },
  },
})
