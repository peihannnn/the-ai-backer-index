import '../src/app.css'
import { mount } from 'svelte'
import Proto from './Proto.svelte'
const load = (n) => fetch(`/data/${n}.json`).then((r) => r.json())
Promise.all([load('atlas'), load('evidence')]).then(([atlas, evidence]) => mount(Proto, { target: document.getElementById('app'), props: { atlas, evidence } }))
