/**
 * The faces of the made-up people in the site's demos, each picked by hand and set on a soft tint.
 *
 * Photos: untitledui.com/avatars (from Unsplash and Pexels), free for commercial use without credit, but not for use in
 * a UI kit, theme or template. Cut out, cropped to the face and saved at 160px. Only for these fictional people: the
 * real dashboard never shows a stock photo for a real person.
 */
import type { ImageMetadata } from 'astro';
import { tintBackground, type AvatarTint } from '../lib/avatar';
import alex from '../assets/people/alex.webp';
import chloe from '../assets/people/chloe-dubois.webp';
import daniel from '../assets/people/daniel-park.webp';
import emma from '../assets/people/emma-rossi.webp';
import farhan from '../assets/people/farhan-ali.webp';
import james from '../assets/people/james-wong.webp';
import lena from '../assets/people/lena-fischer.webp';
import leo from '../assets/people/leo-fischer.webp';
import lucas from '../assets/people/lucas-martin.webp';
import maya from '../assets/people/maya-rahman.webp';
import mia from '../assets/people/mia-johnson.webp';
import olivia from '../assets/people/olivia-brown.webp';
import priya from '../assets/people/priya-nair.webp';
import ryan from '../assets/people/ryan-cooper.webp';
import sarah from '../assets/people/sarah-miller.webp';

const PEOPLE: Record<string, [ImageMetadata, AvatarTint]> = {
  'Sarah Miller': [sarah, 'sky'],
  'Chloe Dubois': [chloe, 'pink'],
  'Daniel Park': [daniel, 'peach'],
  'Farhan Ali': [farhan, 'mint'],
  'Lucas Martin': [lucas, 'sand'],
  'Leo Fischer': [leo, 'blue'],
  'Emma Rossi': [emma, 'lilac'],
  'James Wong': [james, 'slate'],
  'Lena Fischer': [lena, 'sage'],
  'Mia Johnson': [mia, 'violet'],
  'Olivia Brown': [olivia, 'sky'],
  'Ryan Cooper': [ryan, 'slate'],
  // The team. In the channel demos they sign by first name.
  'Priya Nair': [priya, 'violet'],
  Priya: [priya, 'violet'],
  'Maya Rahman': [maya, 'peach'],
  Maya: [maya, 'peach'],
  Alex: [alex, 'blue'],
};

/** Someone's photo on their tint, as a CSS `background`. Undefined for a name that isn't one of these people. */
export function portrait(name: string): string | undefined {
  const person = PEOPLE[name];
  return person && `url('${person[0].src}') center / cover no-repeat, ${tintBackground(person[1])}`;
}

/** The same as a `style` attribute, for a name that must have a photo. */
export function portraitStyle(name: string): string {
  const background = portrait(name);
  if (!background) throw new Error(`No photo for "${name}": add one in src/data/people.ts.`);
  return `background: ${background}`;
}
