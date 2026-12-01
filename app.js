const LEVELS = [
  ...Array.from({ length: 11 }, (_, n) => ({
    id: n,
    name: `Steg ${n} · ${n}:ans tabell`,
    questions: 10,
    create: () => shuffle(Array.from({ length: 11 }, (_, factor) => ({ a: n, b: factor }))).slice(0, 10)
  })),
  { id: 11, name: "Steg 11 · Lätt blandning", questions: 20, min: 2, max: 11, products: [2,3] },
  { id: 12, name: "Steg 12 · Blandning till 12", questions: 20, min: 2, max: 12, products: [2,3,4] },
  { id: 13, name: "Steg 13 · Blandning till 13", questions: 20, min: 2, max: 13, products: [2,3,4,5] },
  { id: 14, name: "Steg 14 · Blandning till 14", questions: 20, min: 2, max: 14, products: [2,3,4,5,6] },
  { id: 15, name: "Steg 15 · Multiplikationsmästaren", questions: 20, min: 2, max: 15, products: [2,3,4,5,6,7,8,9,10] }
];

const $ = s => document.querySelector(s);
let currentLevel = 0;
let questions = [];
let questionIndex = 0;
let score = 0;
let locked = false;
let progress = loadProgress();

function loadProgress() {
  try { return JSON.parse(localStorage.getItem("multiplikationsresan-progress")) || { unlocked: 0, stars: {} }; }
  catch { return { unlocked: 0, stars: {} }; }
}
function saveProgress() { localStorage.setItem("multiplikationsresan-progress", JSON.stringify(progress)); }
function shuffle(items) { return [...items].sort(() => Math.random() - 0.5); }
function randomInt(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

function mixedQuestions(level) {
  const result=[];
  const used=new Set();
  while(result.length<level.questions){
    const a=level.products[randomInt(0,level.products.length-1)];
    const b=randomInt(level.min,level.max);
    const key=`${a}x${b}`;
    if(!used.has(key)){ used.add(key); result.push({a,b}); }
    if(used.size >= level.products.length*(level.max-level.min+1) && result.length<level.questions){ used.clear(); }
  }
  return shuffle(result);
}

function buildLevelMap(){
  const box=$("#levelGrid"); box.innerHTML="";
  LEVELS.forEach(level=>{
    const b=document.createElement("button");
    const unlocked=level.id<=progress.unlocked;
    const best=progress.stars[level.id] ?? null;
    b.type="button";
    b.className=`level-button ${!unlocked?"locked":best!==null?"done":"current"}`;
    b.innerHTML=`${unlocked?"🚀":"🔒"} Steg ${level.id}<small>${level.id<=10?level.id+":ans tabell":"Blandade tal"}${best!==null?` · ⭐ ${best}`:""}</small>`;
    b.disabled=!unlocked;
    b.addEventListener("click",()=>startLevel(level.id));
    box.appendChild(b);
  });
}

function startLevel(id){
  currentLevel=id; const level=LEVELS[id];
  questions=level.create?level.create():mixedQuestions(level);
  questionIndex=0; score=0; $("#score").textContent="0";
  $("#home").classList.add("hidden"); $("#finish").classList.add("hidden"); $("#quiz").classList.remove("hidden");
  renderQuestion();
}

function makeChoices(q){
  const correct=q.a*q.b; const values=new Set([correct]);
  const offsets=[-10,-5,-3,-2,-1,1,2,3,5,10];
  while(values.size<4){
    const v=correct+offsets[randomInt(0,offsets.length-1)];
    if(v>=0) values.add(v);
  }
  return shuffle([...values]);
}

function hintFor(q){
  if(q.a===0||q.b===0) return "Allt gånger 0 blir 0.";
  if(q.a===1) return `En grupp med ${q.b} är ${q.b}.`;
  if(q.b===1) return `En grupp med ${q.a} är ${q.a}.`;
  const smaller=Math.min(q.a,q.b), larger=Math.max(q.a,q.b);
  if(smaller<=5) return `Räkna ${larger} i taget ${smaller} gånger: ${Array.from({length:smaller},(_,i)=>larger*(i+1)).join(", ")}.`;
  return `Dela upp talet: ${q.a} × ${q.b} = ${q.a} × ${q.b-1} + ${q.a}.`;
}

function renderQuestion(){
  locked=false; const q=questions[questionIndex], level=LEVELS[currentLevel];
  $("#progress").textContent=`Fråga ${questionIndex+1} av ${questions.length}`;
  $("#bar").style.width=`${(questionIndex+1)/questions.length*100}%`;
  $("#levelName").textContent=level.name;
  $("#question").textContent=`${q.a} × ${q.b} = ?`;
  $("#hint").textContent=hintFor(q); $("#hint").classList.add("hidden");
  $("#nextBtn").classList.add("hidden");
  $("#feedback").className="feedback"; $("#feedback").textContent="🌟 Ta det lugnt och räkna steg för steg.";
  const box=$("#answers"); box.innerHTML="";
  makeChoices(q).forEach(value=>{
    const b=document.createElement("button"); b.type="button"; b.textContent=value;
    b.addEventListener("click",()=>checkAnswer(value,q)); box.appendChild(b);
  });
}

function checkAnswer(value,q){
  if(locked)return;
  if(value===q.a*q.b){
    locked=true; score++; $("#score").textContent=score;
    const cheers=["🎉 Helt rätt!","🚀 Snyggt räknat!","⭐ Fantastiskt!","🤖 Robot-rätt!","🏆 Du är på väg mot mästarnivå!"];
    $("#feedback").className="feedback good";
    $("#feedback").textContent=`${cheers[randomInt(0,cheers.length-1)]} ${q.a} × ${q.b} = ${q.a*q.b}.`;
    $("#nextBtn").classList.remove("hidden");
  }else{
    $("#feedback").className="feedback try";
    $("#feedback").textContent=`💛 Bra försök! ${hintFor(q)} Prova igen.`;
    $("#hint").classList.remove("hidden");
  }
}

function finishLevel(){
  progress.stars[currentLevel]=Math.max(progress.stars[currentLevel]||0,score);
  if(score>=Math.ceil(questions.length*0.7) && currentLevel<15) progress.unlocked=Math.max(progress.unlocked,currentLevel+1);
  saveProgress();
  $("#quiz").classList.add("hidden"); $("#finish").classList.remove("hidden");
  const needed=Math.ceil(questions.length*0.7);
  $("#result").textContent=score>=needed?`Du fick ${score} av ${questions.length} stjärnor. Nästa steg är upplåst!`:`Du fick ${score} av ${questions.length}. Få minst ${needed} rätt för att låsa upp nästa steg.`;
  $("#nextLevelBtn").classList.toggle("hidden",currentLevel>=15||score<needed);
}

function showHome(){ $("#quiz").classList.add("hidden"); $("#finish").classList.add("hidden"); $("#home").classList.remove("hidden"); buildLevelMap(); }

$("#hintBtn").addEventListener("click",()=>$("#hint").classList.toggle("hidden"));
$("#nextBtn").addEventListener("click",()=>{ questionIndex++; questionIndex<questions.length?renderQuestion():finishLevel(); });
$("#homeBtn").addEventListener("click",showHome);
$("#finishHomeBtn").addEventListener("click",showHome);
$("#retryBtn").addEventListener("click",()=>startLevel(currentLevel));
$("#nextLevelBtn").addEventListener("click",()=>startLevel(Math.min(15,currentLevel+1)));
$("#resetBtn").addEventListener("click",()=>{ if(confirm("Vill du nollställa alla stjärnor och låsta steg?")){ progress={unlocked:0,stars:{}}; saveProgress(); buildLevelMap(); } });

buildLevelMap();
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js"));