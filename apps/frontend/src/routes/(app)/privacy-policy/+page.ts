import type { PageLoad } from './$types';
import { privacyPolicy } from './policy.js';

export const prerender = true;

export const load: PageLoad = () => privacyPolicy();
