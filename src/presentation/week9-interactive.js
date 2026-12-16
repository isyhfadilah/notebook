// Presentation interactions: reveal the actual cleaning stages and inspect negation.
const cleanSlide=slides[5];
const cleanRows=[...cleanSlide.querySelectorAll('tbody tr')];
const cleanBar=document.createElement('div');cleanBar.className='interact';
cleanBar.innerHTML='<span>Telusuri perubahan teks</span><button type="button">Langkah berikutnya</button><button type="button">Tampilkan semua</button>';
cleanSlide.querySelector('table').before(cleanBar);
let stage=0;
function paintStages(){cleanRows.forEach((r,i)=>{r.classList.toggle('pending',i>stage);r.classList.toggle('current-stage',i===stage)});cleanBar.querySelector('button').disabled=stage===cleanRows.length-1;}
cleanBar.children[1].onclick=()=>{stage=Math.min(stage+1,cleanRows.length-1);paintStages()};
cleanBar.children[2].onclick=()=>{stage=cleanRows.length-1;paintStages()};paintStages();
const negSlide=slides[10];const negDemo=document.createElement('div');negDemo.className='interact neg-demo';
negDemo.innerHTML='<button type="button" aria-pressed="true">Negasi: dipertahankan</button><strong>tidak bagus</strong><span>Makna negatif tetap ada.</span>';
negSlide.querySelector('.chips.protected').after(negDemo);
negDemo.querySelector('button').onclick=()=>{const b=negDemo.querySelector('button'),keep=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',keep);b.textContent=keep?'Negasi: dipertahankan':'Negasi: dibuang';negDemo.querySelector('strong').textContent=keep?'tidak bagus':'bagus';negDemo.querySelector('span').textContent=keep?'Makna negatif tetap ada.':'Makna berubah menjadi positif.'};
document.querySelectorAll('.dictionary>div').forEach(row=>{row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-pressed','false');row.title='Klik untuk menyorot pasangan kata';const toggle=()=>{const on=row.classList.toggle('selected-word');row.setAttribute('aria-pressed',on)};row.onclick=toggle;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggle()}}});
window.addEventListener('beforeprint',()=>{stage=cleanRows.length-1;paintStages()});
negDemo.querySelector('button').addEventListener('click',()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    negDemo.querySelector('strong').animate([
        {opacity:.3,transform:'translateY(5px)'},
        {opacity:1,transform:'translateY(0)'}
    ],{duration:220,easing:'ease-out'});
});
// Fullscreen navigation floats over the canvas and hides when idle.
let controlTimer;
const fullButton=document.querySelector('#full');
function revealControls(){
    if(!document.fullscreenElement)return;
    document.documentElement.classList.add('controls-visible');
    clearTimeout(controlTimer);
    controlTimer=setTimeout(()=>document.documentElement.classList.remove('controls-visible'),2200);
}
document.addEventListener('fullscreenchange',()=>{
    fullButton.textContent=document.fullscreenElement?'Keluar layar penuh':'Layar penuh';
    clearTimeout(controlTimer);
    document.documentElement.classList.remove('controls-visible');
    if(document.fullscreenElement){
        fullButton.blur();
        revealControls();
    }
    requestAnimationFrame(resize);
});
document.addEventListener('mousemove',revealControls,{passive:true});
document.addEventListener('touchstart',revealControls,{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Tab')revealControls()});
