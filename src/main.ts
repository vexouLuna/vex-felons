import '@vex/ui/fonts.css'
import '@vex/ui/style.css'
import './styles.css'

import { VxBuild, siteInfo } from '@vex/ui'
import { syncDocumentTitle } from '@vex/ui/utils'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

import App from './App.vue'
import { account } from './lib/session'

const router = createRouter({
  history: createWebHistory(),
  // vex-gallery answers /p/… and /cats/… first, to add their link previews: a page moved from there has none.
  routes: [
    { path: '/', name: 'album', component: () => import('./pages/AlbumPage.vue') },
    { path: '/p/:id', name: 'photo', meta: { title: 'Photo' }, component: () => import('./pages/PhotoPage.vue'), props: true },
    { path: '/cats', name: 'cats', meta: { title: 'The cats' }, component: () => import('./pages/CatsPage.vue') },
    { path: '/cats/:slug', name: 'cat', meta: { title: 'Cat' }, component: () => import('./pages/CatPage.vue'), props: true },
    { path: '/upload', name: 'upload', meta: { title: 'Upload' }, component: () => import('./pages/UploadPage.vue') },
    { path: '/manage', name: 'manage', meta: { title: 'Manage' }, component: () => import('./pages/ManagePage.vue') },
    { path: '/:pathMatch(.*)*', meta: { title: 'Not found' }, component: () => import('./pages/NotFoundPage.vue') },
  ],
  scrollBehavior: (to, from, saved) => saved ?? (to.path !== from.path ? { top: 0 } : undefined),
})

syncDocumentTitle(router, siteInfo('cats').host)

createApp(App).use(router).use(VxBuild, { commit: __COMMIT__ }).use(account).mount('#app')
