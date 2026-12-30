import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// Relative base: works at starbacked.github.io, in a folder of another site, and on localhost.
export default defineConfig({ base: './', plugins: [svelte()] })
