export const TITLE='In Memory of Tim Bergling';
// These quotations and displayed attributions are transcribed from the supplied reference.
export const QUOTES=[
  [
    "Thank you for inspiring me and millions others.",
    "Martin Garrix"
  ],
  [
    "Thank you for your beautiful melodies.",
    "David Guetta"
  ],
  [
    "He was so kind, humble, talented and inspiring. Gone far too soon.",
    "Zedd"
  ],
  [
    "Thank you for changing the world with your amazing music.",
    "Hardwell"
  ],
  [
    "There will never ever be another like him.",
    "The Chainsmokers"
  ],
  [
    "Millions of people will remember you forever.",
    "Alesso"
  ],
  [
    "Maybe that’s the closest thing we have to immortality.",
    "Skrillex"
  ]
];

// The plain HTML fallback uses the same markup with a page-level heading.
export function article(level='h2'){
 const page=level==='h1',heading=page?'h1':'h2';
 const tributes=QUOTES.map(([words,credit])=>`<figure class="tribute-quote"><blockquote><p>“${words}”</p></blockquote><figcaption><span aria-hidden="true">— </span>${credit}</figcaption></figure>`).join('\n');
 return `<article class="tribute-note">
<div class="tribute-heading">
<${heading} class="tribute-kicker" id="dedication-title"${page?'':' tabindex="-1" autofocus'}>${TITLE}</${heading}>
<p class="tribute-artist">Avicii</p>
<p class="tribute-years">1989 — 2018</p>
</div>
<div class="tribute-text">${tributes}</div>
<div class="tribute-footer"><img src="./mark.svg" alt="" width="22" height="11"><p>The music lives on.</p></div>
</article>`;
}
