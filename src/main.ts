import { mount } from 'svelte';
import Demo from './components/lab/SandGarden.svelte';
import './style.css';

const locale = new URLSearchParams(location.search).get('lang') === 'tr' ? 'tr' : 'en';
document.documentElement.lang = locale;
document.title = locale === 'tr' ? 'Elementler' : 'Elements';
mount(Demo, {
  target: document.getElementById('app')!,
  props: { locale }
});
