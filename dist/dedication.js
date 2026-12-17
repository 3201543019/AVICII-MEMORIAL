export const TITLE='In Memory of Tim Bergling';
export const TEXT=[
 'I grew up with Avicii’s music. As the years went by, many of my favorites changed. He never did. He was, and always will be, my number one.',
 'I hope his music is never forgotten, and that years from now, someone hearing it for the first time feels what I felt when I was growing up.'
];
export const article=()=>'<article class="memorial-note"><p class="eyebrow">AVICII • 1989–2018</p><h2 id="dedication-title" tabindex="-1" autofocus>'+TITLE+'</h2>'+TEXT.map(p=>'<p>'+p+'</p>').join('')+'</article>';
