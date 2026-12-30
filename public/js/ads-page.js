// Fills the ad spaces on the plain game pages in /games/.
import { fill } from './lib/ads.js';
document.querySelectorAll('.adspace').forEach(fill);
