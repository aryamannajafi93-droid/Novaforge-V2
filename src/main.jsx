import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LocalNotifications } from '@capacitor/local-notifications';
import { registerPlugin, Capacitor } from '@capacitor/core';
const NovaforgeWidget = registerPlugin('NovaforgeWidget');
import {
  Activity, Award, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown,
  Circle, Dumbbell, Flame, GraduationCap, LayoutDashboard, ListTodo, Menu,
  Music2, Plus, Settings, Sparkles, Target, Timer, Trophy, X, Zap, Palette,
  Camera, NotebookPen, ArrowUpRight, Trash2, MoveUp, MoveDown, Moon, Sun,
  BarChart3, Play, LockKeyhole, CircleHelp, RotateCcw
} from 'lucide-react';
import './style.css';

async function scheduleTaskReminder(task, notify=()=>{}) {
  if (!task.dueAt) return;
  const at = new Date(task.dueAt);
  if (Number.isNaN(at.getTime()) || at <= new Date()) { notify('Choose a future reminder time'); return; }
  try {
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') { notify('Allow notifications in Android settings'); return; }
    await LocalNotifications.schedule({ notifications: [{ id: Number(task.id % 2147483000), title: 'Novaforge · Task reminder', body: task.title, schedule: { at }, extra: { taskId: task.id } }] });
    notify('Task reminder scheduled');
  } catch (error) { console.warn('Notification scheduling failed', error); notify('Could not schedule reminder'); }
}
async function cancelTaskReminder(id) {
  try { await LocalNotifications.cancel({ notifications: [{ id: Number(id % 2147483000) }] }); } catch (error) { console.warn('Could not cancel task reminder', error); }
}

const defaultThemes = [
  {id:'obsidian',name:'Obsidian',bg:'#090b0f',panel:'#12161d',panel2:'#191f28',text:'#f4f6f8',muted:'#8993a1',accent:'#a3e635'},
  {id:'pureblack',name:'Pure Black',bg:'#000000',panel:'#101010',panel2:'#1b1b1b',text:'#ffffff',muted:'#a0a0a0',accent:'#ffffff'},
  {id:'paper',name:'Pure White',bg:'#f4f5f7',panel:'#ffffff',panel2:'#e9ebef',text:'#17191d',muted:'#68707c',accent:'#17191d'},
  {id:'emerald',name:'Emerald',bg:'#081711',panel:'#10251b',panel2:'#183526',text:'#edfff4',muted:'#91b5a0',accent:'#42d69a'},
  {id:'midnight',name:'Midnight',bg:'#111124',panel:'#1a1a35',panel2:'#252548',text:'#f3f1ff',muted:'#aaa7ce',accent:'#a18bff'},
  {id:'ocean',name:'Ocean',bg:'#071722',panel:'#102735',panel2:'#183746',text:'#effaff',muted:'#91adbd',accent:'#49c6e5'},
  {id:'crimson',name:'Crimson',bg:'#1a0b10',panel:'#29131a',panel2:'#391a24',text:'#fff2f4',muted:'#c29aa4',accent:'#ff6684'},
  {id:'amber',name:'Amber',bg:'#191309',panel:'#292014',panel2:'#392d1b',text:'#fff8e9',muted:'#c2ad86',accent:'#f5b942'},
  {id:'lavender',name:'Lavender',bg:'#171321',panel:'#241d32',panel2:'#332842',text:'#faf5ff',muted:'#b8a9c9',accent:'#d2a7ff'},
  {id:'forest',name:'Forest',bg:'#101710',panel:'#1a251a',panel2:'#263426',text:'#f2fff0',muted:'#a3b59d',accent:'#a3d977'},
  {id:'slate',name:'Slate',bg:'#11151a',panel:'#1b222a',panel2:'#27313b',text:'#f1f5f9',muted:'#9aa7b5',accent:'#9bb7d4'},
  {id:'sunset',name:'Sunset',bg:'#1c1112',panel:'#2c1a1c',panel2:'#3d2526',text:'#fff3ed',muted:'#c8a49a',accent:'#ff9a76'},
  {id:'ice',name:'Ice',bg:'#101a20',panel:'#192a32',panel2:'#223943',text:'#f0fbff',muted:'#9ab8c2',accent:'#8ce4ee'},
  {id:'rose',name:'Rose',bg:'#1b1118',panel:'#2a1b26',panel2:'#3a2634',text:'#fff3fa',muted:'#c5a4b8',accent:'#f18bc0'},
  {id:'mono',name:'Graphite',bg:'#151515',panel:'#202020',panel2:'#2b2b2b',text:'#f5f5f5',muted:'#a0a0a0',accent:'#bdbdbd'}
];
const ranks = [
  ['Rookie',0],['Beginner',250],['Apprentice',600],['Learner',1000],['Dedicated',1600],
  ['Disciplined',2400],['Achiever',3500],['Elite',5000],['Master',7000],['Grandmaster',10000],
  ['Legend',15000],['Mythic',22000],['Ascendant',32000],['Transcendent',45000],['Apex',65000]
];
const rankIcons = ['✦','◈','✧','⌁','⬟','⚒','➶','✹','♜','♛','☄','❖','♞','✺','♔'];
const starterTasks = [
  {id:1,title:'Tar practice',category:'Music',minutes:30,done:false},
  {id:2,title:'Study session',category:'Education',minutes:45,done:false},
  {id:3,title:'Mobility & movement',category:'Fitness',minutes:15,done:false}
];
const skills = [
  ['Push-up','Beginner','Build pushing strength and control.','Strength'],
  ['Pull-up','Beginner','Develop pulling strength with controlled reps.','Strength'],
  ['Parallel-bar dip','Beginner','Build upper-body pushing control.','Strength'],
  ['L-sit','Intermediate','Develop core compression and support strength.','Core'],
  ['Tuck planche','Advanced','Learn planche balance through a compact tuck.','Balance'],
  ['Handstand','Intermediate','Practice balance, alignment and shoulder control.','Balance'],
  ['Skin the cat','Advanced','A shoulder mobility and body-control skill.','Mobility'],
  ['Front lever','Advanced','Build straight-body pulling strength progressively.','Strength'],
  ['Back lever','Advanced','Develop shoulder extension strength and control.','Strength'],
  ['Full planche','Expert','An advanced straight-arm balance skill.','Balance'],
  ['Human flag','Expert','A challenging lateral body-control skill.','Balance'],
  ['One-arm pull-up progression','Expert','A long-term unilateral pulling progression.','Strength']
];
const initial = () => ({
  tasks: starterTasks, xp:0, history:[], habits:[], theme:'obsidian', customThemes:[],
  widgets:['tasks','rank','focus','practice','weekly'], focus:'Skill development',
  notes:'', photo:'', completedDays:0, streak:0
});
function load(){ try { return {...initial(),...JSON.parse(localStorage.getItem('novaforge-v1')||'{}')}; } catch { return initial(); } }
function App(){
  const [data,setData]=useState(load);
  const [page,setPage]=useState('Home');
  const [menu,setMenu]=useState(false);
  const [newTask,setNewTask]=useState('');
  const [category,setCategory]=useState('Personal');
  const [minutes,setMinutes]=useState('20');
  const [dueAt,setDueAt]=useState('');
  const [level,setLevel]=useState('Beginner');
  const [filter,setFilter]=useState('All');
  const [newTheme,setNewTheme]=useState({name:'My theme',bg:'#090b0f',panel:'#151a22',text:'#f4f6f8',accent:'#a3e635'});
  const [toast,setToast]=useState('');
  useEffect(()=>{localStorage.setItem('novaforge-v1',JSON.stringify(data));},[data]);
  useEffect(()=>{const go=e=>setPage(e.detail);window.addEventListener('novaforge-nav',go);return()=>window.removeEventListener('novaforge-nav',go);},[]);
  const theme=[...defaultThemes,...data.customThemes].find(t=>t.id===data.theme)||defaultThemes[0];
  useEffect(()=>{
    const root=document.documentElement;
    root.style.setProperty('--bg',theme.bg); root.style.setProperty('--panel',theme.panel);
    root.style.setProperty('--panel2',theme.panel2||theme.panel); root.style.setProperty('--text',theme.text);
    root.style.setProperty('--muted',theme.muted||'#9299a5'); root.style.setProperty('--accent',theme.accent);
  },[theme]);
  const rankIndex=ranks.reduce((n,r,i)=>data.xp>=r[1]?i:n,0);
  const rank=ranks[rankIndex], next=ranks[rankIndex+1];
  const progress=next?Math.max(0,Math.min(100,(data.xp-rank[1])/(next[1]-rank[1])*100)):100;
  useEffect(()=>{
    if (!Capacitor.isNativePlatform()) return;
    NovaforgeWidget.updateRank({rank:rank[0],icon:rankIcons[rankIndex],xp:data.xp,progress:Math.round(progress),next:next?next[0]:'MAX RANK'}).catch(error=>console.warn('Home-screen widget update failed',error));
  },[rankIndex,data.xp,progress,next]);
  const done=data.tasks.filter(t=>t.done).length;
  const pct=data.tasks.length?Math.round(done/data.tasks.length*100):0;
  const notify=(s)=>{setToast(s);setTimeout(()=>setToast(''),2200);};
  function update(patch){setData(d=>({...d,...patch}));}
  function earn(amount,reason){
    setData(d=>({...d,xp:d.xp+amount,history:[{id:Date.now(),amount,reason,date:new Date().toLocaleDateString()},...d.history].slice(0,40)}));
    notify(`+${amount} XP earned`);
  }
  async function addTask(e){
    e.preventDefault(); if(!newTask.trim())return;
    const id=Date.now();
    const task={id,title:newTask.trim(),category,minutes:Number(minutes)||0,done:false,dueAt:dueAt||null};
    update({tasks:[...data.tasks,task]});
    setNewTask(''); setDueAt(''); notify('Task added');
    if(task.dueAt) await scheduleTaskReminder(task, notify);
  }
  async function toggleTask(id){
    const task=data.tasks.find(t=>t.id===id); if(!task)return;
    if(!task.done){ earn(25,`Completed: ${task.title}`); await cancelTaskReminder(id); }
    update({tasks:data.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)});
  }
  async function removeTask(id){await cancelTaskReminder(id);update({tasks:data.tasks.filter(t=>t.id!==id)});}
  function addTheme(){
    const id='custom-'+Date.now();
    update({customThemes:[...data.customThemes,{...newTheme,id,panel2:newTheme.panel,muted:'#9aa3af'}],theme:id});
    notify('Custom theme saved');
  }
  function moveWidget(id,dir){
    const a=[...data.widgets],i=a.indexOf(id),j=i+dir;
    if(j<0||j>=a.length)return; [a[i],a[j]]=[a[j],a[i]]; update({widgets:a});
  }
  const nav=[['Home',LayoutDashboard],['Tasks',ListTodo],['Academy',Dumbbell],['Progress',BarChart3],['Widgets',Sparkles],['Features',BookOpen],['Skill Tree',Target],['Coach',Activity],['Settings',Settings]];
  const widgetNames={tasks:'Today’s tasks',rank:'Rank card',focus:'Training focus',practice:'Practice tracker',weekly:'Weekly overview',notes:'Quick notes'};
  const pageTitle=page==='Academy'?'Calisthenics Academy':page;
  return <div className="app-shell">
    <aside className={`sidebar ${menu?'open':''}`}>
      <div className="brand"><div className="brand-mark">N</div><div><b>NOVAFORGE</b><small>BUILD YOUR OWN WAY</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([name,Icon])=><button key={name} className={`nav-item ${page===name?'active':''}`} onClick={()=>{setPage(name);setMenu(false)}}><Icon size={18}/><span>{name}</span>{name==='Tasks'&&data.tasks.length>0&&<em>{data.tasks.length}</em>}</button>)}
      <div className="sidebar-bottom"><div className="mini-rank"><Award size={18}/><div><b>{rank[0]}</b><small>{data.xp.toLocaleString()} XP</small></div></div><small className="version">NOVAFORGE • ANDROID EDITION</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMenu(!menu)}><Menu/></button><div><span className="eyebrow">YOUR PERSONAL SPACE</span><h1>{pageTitle}</h1></div><div className="top-actions"><div className="xp-pill"><Zap size={15}/>{data.xp.toLocaleString()} XP</div><div className="avatar">N</div></div></header>
      <div className="content">
        {page==='Home'&&<Home data={data} update={update} tasks={data.tasks} toggleTask={toggleTask} rank={rank} next={next} progress={progress} rankIndex={rankIndex} pct={pct} widgetNames={widgetNames} moveWidget={moveWidget} setPage={setPage}/>}
        {page==='Tasks'&&<Tasks tasks={data.tasks} toggleTask={toggleTask} removeTask={removeTask} addTask={addTask} newTask={newTask} setNewTask={setNewTask} category={category} setCategory={setCategory} minutes={minutes} setMinutes={setMinutes} dueAt={dueAt} setDueAt={setDueAt} pct={pct}/>}
        {page==='Academy'&&<Academy filter={filter} setFilter={setFilter} level={level} setLevel={setLevel}/>}
        {page==='Skill Tree'&&<SkillTree data={data} update={update} xp={data.xp}/>}
        {page==='Progress'&&<Progress data={data} rank={rank} next={next} progress={progress} rankIndex={rankIndex}/>}
        {page==='Widgets'&&<Widgets data={data} update={update} widgetNames={widgetNames} moveWidget={moveWidget}/> }
        {page==='Features'&&<FeatureHub data={data} update={update} notify={notify}/>}
        {page==='Coach'&&<Coach data={data} update={update}/>}
        {page==='Settings'&&<SettingsPage data={data} update={update} newTheme={newTheme} setNewTheme={setNewTheme} addTheme={addTheme}/>}
      </div>
      <footer>Made for steady progress <span>•</span> NOVAFORGE</footer>
    </main>
    {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
function SectionHead({eyebrow,title,desc,action}){return <div className="section-head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{desc&&<p>{desc}</p>}</div>{action}</div>}
function Card({children,className=''}){return <section className={`card ${className}`}>{children}</section>}
function Home({data,update,tasks,toggleTask,rank,next,progress,pct,widgetNames,moveWidget,setPage}){
 const widgets={
  tasks:<Card><div className="card-head"><div><span className="eyebrow">STAY ON TRACK</span><h3>Today's tasks</h3></div><button className="text-btn" onClick={()=>setPage('Tasks')}>View all <ArrowUpRight size={15}/></button></div><div className="task-list">{tasks.slice(0,4).map(t=><TaskRow key={t.id} task={t} toggle={toggleTask}/>)}</div><div className="progress-line"><span style={{width:pct+'%'}}/></div><small className="muted">{tasks.filter(t=>t.done).length} of {tasks.length} completed</small></Card>,
  rank:<Card className="rank-card"><div className="rank-top"><div><span className="eyebrow">YOUR CURRENT RANK</span><h3>{rank[0]}</h3><p>{data.xp.toLocaleString()} total XP</p></div><div className="rank-emblem rank-symbol">{rankIcons[rankIndex]}</div></div><div className="progress-line"><span style={{width:progress+'%'}}/></div><div className="rank-foot"><small>{next?`${(next[1]-data.xp).toLocaleString()} XP to ${next[0]}`:'Highest rank reached'}</small><b>{Math.round(progress)}%</b></div><button className="text-btn" onClick={()=>setPage('Progress')}>View rank journey <ArrowUpRight size={15}/></button></Card>,
  focus:<Card><div className="card-head"><div><span className="eyebrow">TRAINING PRIORITY</span><h3>Current focus</h3></div><Target size={20} className="muted"/></div><select value={data.focus} onChange={e=>update({focus:e.target.value})}><option>Skill development</option><option>Strength</option><option>Mobility & flexibility</option><option>Endurance</option><option>General fitness</option><option>Athletic performance</option></select><p className="muted">Choose a focus that supports your current goals.</p></Card>,
  practice:<Card><div className="card-head"><div><span className="eyebrow">LIFESTYLE</span><h3>Practice tracker</h3></div><Music2 size={20} className="muted"/></div><div className="stat-big">{tasks.filter(t=>t.category==='Music'&&t.done).length}<small> music tasks completed</small></div><button className="secondary-btn" onClick={()=>setPage('Tasks')}>Manage activities</button></Card>,
  weekly:<Card><div className="card-head"><div><span className="eyebrow">CONSISTENCY</span><h3>Weekly overview</h3></div><CalendarDays size={20} className="muted"/></div><div className="week-bars">{['M','T','W','T','F','S','S'].map((d,i)=><div key={i}><span style={{height:`${[35,65,45,80,55,25,12][i]}%`}}/><small>{d}</small></div>)}</div><small className="muted">A visual placeholder until daily history is collected.</small></Card>,
  notes:<Card><div className="card-head"><div><span className="eyebrow">QUICK CAPTURE</span><h3>Quick notes</h3></div><NotebookPen size={20} className="muted"/></div><textarea value={data.notes} onChange={e=>update({notes:e.target.value})} placeholder="Write an idea, reminder or thought…"/></Card>
 };
 return <><div className="welcome"><div><span className="eyebrow">WELCOME BACK</span><h2>Make today <i>count.</i></h2><p>Small steps. Real progress. Your journey, your pace.</p></div><div className="welcome-icon"><Sparkles size={28}/></div></div><div className="stat-grid"><Stat icon={ListTodo} label="Tasks completed" value={`${tasks.filter(t=>t.done).length}/${tasks.length}`}/><Stat icon={Zap} label="Total experience" value={data.xp.toLocaleString()+' XP'}/><Stat icon={Award} label="Current rank" value={rank[0]}/></div><div className="dashboard-grid">{data.widgets.map(id=><div key={id} className="widget-wrap">{widgets[id]||null}</div>)}</div></>;
}
function Stat({icon:Icon,label,value}){return <Card className="stat-card"><div className="stat-icon"><Icon size={18}/></div><small>{label}</small><b>{value}</b></Card>}
function TaskRow({task,toggle}){return <div className={`task-row ${task.done?'done':''}`}><button className="check-btn" onClick={()=>toggle(task.id)} aria-label="Toggle task">{task.done?<CheckCircle2 size={21}/>:<Circle size={21}/>}</button><div className="task-info"><b>{task.title}</b><small>{task.category} {task.minutes?`· ${task.minutes} min`:''}{task.dueAt?` · Reminder ${new Date(task.dueAt).toLocaleString()}`:''}</small></div><span className="task-state">{task.done?'DONE':''}</span></div>}
function Tasks({tasks,toggleTask,removeTask,addTask,newTask,setNewTask,category,setCategory,minutes,setMinutes,dueAt,setDueAt,pct}){
 return <><SectionHead eyebrow="YOUR DAILY SYSTEM" title="Tasks & lifestyle" desc="Bring your training, music, learning and everyday goals together."/><Card><form className="add-form" onSubmit={addTask}><div className="field wide"><label>New task</label><input value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="e.g. Practise tar scales" maxLength="70"/></div><div className="field"><label>Category</label><select value={category} onChange={e=>setCategory(e.target.value)}>{['Personal','Music','Education','Fitness','Sports','Creative','Other'].map(x=><option key={x}>{x}</option>)}</select></div><div className="field time-field"><label>Minutes</label><input type="number" min="0" max="600" value={minutes} onChange={e=>setMinutes(e.target.value)}/></div><div className="field wide"><label>Reminder date & time (optional)</label><input type="datetime-local" value={dueAt} min={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)} onChange={e=>setDueAt(e.target.value)}/></div><button className="primary-btn add-btn"><Plus size={17}/> Add task</button></form></Card><Card><div className="card-head"><div><span className="eyebrow">TODAY</span><h3>Your checklist</h3></div><b className="muted">{pct}% done</b></div><div className="task-list large">{tasks.map(t=><div className="task-with-delete" key={t.id}><TaskRow task={t} toggle={toggleTask}/><button className="delete-btn" onClick={()=>removeTask(t.id)} aria-label="Delete task"><Trash2 size={16}/></button></div>)}</div>{!tasks.length&&<div className="empty">No tasks yet. Add your first one above.</div>}</Card><p className="hint"><Zap size={15}/> Completing a task earns 25 XP. You can untick a task if you marked it by mistake; XP already earned is not deducted.</p></>;
}
function Academy({filter,setFilter,level,setLevel}){
 const shown=skills.filter(s=>(filter==='All'||s[1]===filter));
 return <><SectionHead eyebrow="LEARN & PROGRESS" title="Calisthenics Academy" desc="Explore skills and build ability through patient, progressive practice."/><div className="academy-banner"><div><span className="eyebrow">YOUR TRAINING PRIORITY</span><h3>Master the fundamentals.</h3><p>Build control, technique and confidence before advancing.</p></div><Dumbbell size={36}/></div><div className="filter-row">{['All','Beginner','Intermediate','Advanced','Expert'].map(x=><button key={x} className={`filter ${filter===x?'selected':''}`} onClick={()=>setFilter(x)}>{x}</button>)}</div><div className="skill-grid">{shown.map((s,i)=><Card key={s[0]} className="skill-card"><div className="skill-top"><span className="skill-number">{String(i+1).padStart(2,'0')}</span><span className={`level-tag ${s[1].toLowerCase()}`}>{s[1]}</span></div><h3>{s[0]}</h3><p>{s[2]}</p><div className="skill-bottom"><span>{s[3]}</span><button className="text-btn" onClick={()=>alert(`${s[0]}\\n\\n${s[2]}\\n\\nUse a gradual progression, prioritize technique and stop if you feel pain.`)}>Learn more <ArrowUpRight size={14}/></button></div></Card>)}</div><p className="hint"><CircleHelp size={15}/> Skill descriptions are introductory. Detailed lessons, demonstrations and personalized progressions are planned for a future update.</p></>;
}
const skillPaths = [
 {id:'strength',name:'Strength Path',icon:'✦',desc:'Build controlled pushing and pulling foundations.',nodes:[
  {id:'push-basics',name:'Push Foundations',stage:'Foundation',xp:0,detail:'Learn comfortable wall or incline push-up variations with controlled movement.'},
  {id:'pull-basics',name:'Pull Foundations',stage:'Foundation',xp:100,detail:'Build pulling foundations with safe, assisted variations and controlled holds.' ,req:'push-basics'},
  {id:'push-control',name:'Push-up Control',stage:'Build',xp:300,detail:'Work toward consistent, technically controlled push-ups.',req:'push-basics'},
  {id:'pull-control',name:'Pull-up Progression',stage:'Build',xp:600,detail:'Progress gradually with assistance; avoid forcing difficult repetitions.',req:'pull-basics'},
  {id:'dip-control',name:'Dip Foundations',stage:'Build',xp:1000,detail:'Develop stable support and shoulder control before deeper ranges.',req:'push-control'},
  {id:'strength-mastery',name:'Strength Foundations Complete',stage:'Milestone',xp:1600,detail:'Review technique and build a balanced, sustainable routine.',req:'pull-control'}]},
 {id:'balance',name:'Balance Path',icon:'◇',desc:'Develop body awareness, coordination and balance.',nodes:[
  {id:'wrist-prep',name:'Wrist & Support Prep',stage:'Foundation',xp:0,detail:'Practice gentle wrist preparation and stable supported positions.'},
  {id:'hollow-shape',name:'Hollow Body Shape',stage:'Foundation',xp:100,detail:'Learn a controlled core position without straining your back.',req:'wrist-prep'},
  {id:'wall-balance',name:'Wall-supported Balance',stage:'Build',xp:300,detail:'Learn alignment with a stable wall and a clear, safe practice area.',req:'hollow-shape'},
  {id:'tuck-balance',name:'Tuck Balance Basics',stage:'Build',xp:700,detail:'Explore beginner balance drills with support and plenty of rest.',req:'wall-balance'},
  {id:'balance-review',name:'Balance Foundations Complete',stage:'Milestone',xp:1400,detail:'Review control, alignment and safe exits before progressing.',req:'tuck-balance'}]},
 {id:'mobility',name:'Mobility Path',icon:'⌁',desc:'Improve comfortable range of motion and movement control.',nodes:[
  {id:'mobility-check',name:'Movement Awareness',stage:'Foundation',xp:0,detail:'Notice comfortable ranges and avoid pushing into pain.'},
  {id:'shoulder-range',name:'Shoulder Mobility',stage:'Foundation',xp:100,detail:'Use gentle, controlled shoulder movements within a comfortable range.',req:'mobility-check'},
  {id:'hip-range',name:'Hip Mobility',stage:'Build',xp:300,detail:'Practice easy hip mobility drills with steady breathing.',req:'mobility-check'},
  {id:'active-range',name:'Active Flexibility',stage:'Build',xp:700,detail:'Build control through comfortable ranges; no forced stretching.',req:'shoulder-range'},
  {id:'mobility-review',name:'Mobility Foundations Complete',stage:'Milestone',xp:1400,detail:'Review consistency and keep sessions relaxed and sustainable.',req:'active-range'}]}
];
function SkillTree({data,update,xp}){
 const completed=data.skillProgress||[];
 const total=skillPaths.reduce((n,p)=>n+p.nodes.length,0);
 const done=completed.length;
 function toggle(node,path){
  if(completed.includes(node.id)){update({skillProgress:completed.filter(id=>id!==node.id)});return;}
  const prereqDone=!node.req||completed.includes(node.req);
  if(xp<node.xp||!prereqDone)return;
  update({skillProgress:[...completed,node.id]});
 }
 return <><SectionHead eyebrow="YOUR DEVELOPMENT MAP" title="Skill Tree" desc="Choose a path, unlock milestones as your XP grows, and record skills you have learned."/>
 <Card className="skilltree-overview"><div><span className="eyebrow">OVERALL MILESTONES</span><h3>{done} / {total} completed</h3><p className="muted">Progress is saved on this device. Completing a node records your milestone; it does not award extra XP.</p></div><div className="progress-line"><span style={{width:`${total?done/total*100:0}%`}}/></div></Card>
 <div className="skilltree-paths">{skillPaths.map(path=>{const pathDone=path.nodes.filter(n=>completed.includes(n.id)).length;return <Card className="skilltree-path" key={path.id}><div className="skilltree-pathhead"><div className="skilltree-pathicon">{path.icon}</div><div><h3>{path.name}</h3><p className="muted">{path.desc}</p></div><b>{pathDone}/{path.nodes.length}</b></div><div className="skilltree-nodes">{path.nodes.map((node,i)=>{const isDone=completed.includes(node.id);const prereqDone=!node.req||completed.includes(node.req);const unlocked=xp>=node.xp&&prereqDone;return <div className={`skilltree-node ${isDone?'completed':''} ${unlocked?'unlocked':'locked'}`} key={node.id}><div className="skilltree-connector"><span>{isDone?<Check size={15}/>:unlocked?String(i+1):<LockKeyhole size={13}/>}</span>{i<path.nodes.length-1&&<i/>}</div><div className="skilltree-nodebody"><div className="skilltree-node-title"><div><small>{node.stage} · {node.xp.toLocaleString()} XP</small><b>{node.name}</b></div><button className={isDone?'secondary-btn':'primary-btn'} disabled={!unlocked&&!isDone} onClick={()=>toggle(node,path)}>{isDone?'Completed':unlocked?'Mark learned':'Locked'}</button></div><p>{node.detail}</p>{!unlocked&&!isDone&&<small className="muted">{!prereqDone?'Complete the previous milestone first.':`Requires ${node.xp.toLocaleString()} total XP.`}</small>}</div></div>})}</div></Card>})}</div>
 <p className="hint"><CircleHelp size={15}/> Unlocks are based on total XP and earlier milestones. This tree is a learning tracker, not an assessment of physical ability. Progress gradually, use safe setups and stop if something hurts.</p></>;
}

function Progress({data,rank,next,progress,rankIndex}){
 return <><SectionHead eyebrow="YOUR JOURNEY" title="Progress & ranks" desc="Every completed activity is a step forward."/><Card className="rank-hero"><div className="rank-emblem big rank-symbol">{rankIcons[rankIndex]}</div><span className="eyebrow">CURRENT RANK · {rankIndex+1} OF {ranks.length}</span><h2>{rank[0]}</h2><div className="xp-total">{data.xp.toLocaleString()} <small>XP</small></div><div className="progress-line"><span style={{width:progress+'%'}}/></div><div className="rank-foot"><small>{next?`${(next[1]-data.xp).toLocaleString()} XP until ${next[0]}`:'You reached the highest rank!'}</small><b>{Math.round(progress)}%</b></div></Card><SectionHead eyebrow="RANK LADDER" title="Your next milestones"/><div className="rank-list">{ranks.map(([name,xp],i)=><div className={`rank-item ${data.xp>=xp?'unlocked':''} ${rank[0]===name?'current':''}`} key={name}><div className="rank-index rank-symbol">{rankIcons[i]}</div><div><b>{name}</b><small>{xp.toLocaleString()} XP required</small></div>{rank[0]===name&&<span className="current-label">CURRENT</span>}</div>)}</div><SectionHead eyebrow="RECENT ACTIVITY" title="XP history"/><Card>{data.history.length?data.history.slice(0,15).map(h=><div className="history-row" key={h.id}><div><b>{h.reason}</b><small>{h.date}</small></div><strong>+{h.amount} XP</strong></div>):<div className="empty">Your XP activity will appear here when you complete tasks.</div>}</Card><p className="hint"><Flame size={15}/> Ranks reward balanced consistency. Rest and recovery are part of progress too.</p></>;
}
function Widgets({data,update,widgetNames,moveWidget}){
 const all=['tasks','rank','focus','practice','weekly','notes'];
 return <><SectionHead eyebrow="MAKE IT YOURS" title="Widget Studio" desc="Choose what appears on your dashboard and arrange it your way."/><Card><div className="card-head"><div><span className="eyebrow">AVAILABLE WIDGETS</span><h3>Your dashboard layout</h3></div><LayoutDashboard size={20}/></div><div className="widget-settings">{all.map(id=><div className="widget-setting" key={id}><div><b>{widgetNames[id]}</b><small>{data.widgets.includes(id)?'Visible on Home':'Hidden from Home'}</small></div><button className={`toggle ${data.widgets.includes(id)?'on':''}`} onClick={()=>update({widgets:data.widgets.includes(id)?data.widgets.filter(x=>x!==id):[...data.widgets,id]})}><span/></button></div>)}</div></Card><Card><div className="card-head"><div><span className="eyebrow">ORDER</span><h3>Arrange widgets</h3></div><MoveUp size={19}/></div>{data.widgets.map((id,i)=><div className="order-row" key={id}><b>{widgetNames[id]}</b><div><button className="icon-btn" disabled={i===0} onClick={()=>moveWidget(id,-1)}><MoveUp size={16}/></button><button className="icon-btn" disabled={i===data.widgets.length-1} onClick={()=>moveWidget(id,1)}><MoveDown size={16}/></button></div></div>)}</Card><p className="hint">These are in-app dashboard widgets. Android home-screen widgets can be added in a later native Android update.</p></>;
}
function Coach({data,update}){
 const [question,setQuestion]=useState('');
 const [photo,setPhoto]=useState('');
 return <><SectionHead eyebrow="YOUR LEARNING COMPANION" title="AI Coach" desc="A future home for guided learning and training support."/><Card className="coach-card"><div className="coach-icon"><Sparkles size={26}/></div><h3>Your coach, your progress.</h3><p>Ask about training principles, skill progressions, practice planning or building a balanced routine.</p><textarea value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Write a question or goal…"/><button className="primary-btn" onClick={()=>alert('AI Coach is a planned feature. It needs a secure AI backend connection before it can answer.')}> <Sparkles size={16}/> Ask coach</button><div className="feature-note"><LockKeyhole size={16}/> AI responses are not connected in this starter build. No question is sent anywhere.</div></Card><Card><div className="card-head"><div><span className="eyebrow">MOVEMENT FEEDBACK</span><h3>Photo preview</h3></div><Camera size={20}/></div><p className="muted">Choose a photo to preview. This version does not analyze movement or diagnose injuries.</p><label className="upload-box"><Camera size={22}/><b>Choose a photo</b><small>Image stays in this app preview</small><input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)setPhoto(URL.createObjectURL(f))}}/></label>{photo&&<img className="photo-preview" src={photo} alt="Selected exercise preview"/>}</Card></>;
}

const featureGroups = [
 ['Smart Weekly Planner','Plan study, tar practice, sports and free time across the week.','planner'],
 ['Habit Builder','Create habits and record consistency without punishing missed days.','habits'],
 ['Exercise Video Library','Save exercise lesson links and technique notes.','videos'],
 ['Focus Mode','Record focused study or practice sessions.','focusSessions'],
 ['Advanced Analytics','Keep weekly/monthly observations and progress notes.','analytics'],
 ['Personal Journal','Save daily reflections, ideas and wins.','journal'],
 ['Achievement Collection','Track personal milestones and accomplishments.','achievements'],
 ['Backup & Sync','Export your Novaforge data as a JSON backup file.','backup'],
 ['Daily Missions','Create a small set of realistic daily objectives.','missions'],
 ['Workout Split Planner','Organize training days by focus; include rest days.','splits'],
 ['Skill Tree','Unlock structured learning paths and track milestones.','skillTree'],
 ['Activity Heatmap','Log activity dates to build a calendar-style consistency view.','heatmap'],
 ['Long-Term Goals','Break larger goals into manageable milestones.','goals'],
 ['Advanced Timers','Use the focus timer below for practice or study sessions.','timers'],
 ['Knowledge Vault','Save useful lessons, tips and reference notes.','vault'],
 ['Music Academy','Track repertoire, techniques and instrument practice goals.','musicAcademy'],
 ['Recovery Tracker','Record energy and rest notes; recovery is part of progress.','recovery'],
 ['Dashboard Presets','Save named dashboard widget arrangements.','presets'],
 ['Personal Timeline','Keep a chronological record of important milestones.','timeline'],
 ['Quick Actions','Shortcuts to common Novaforge areas.','quickActions']
];
function FeatureHub({data,update,notify}){
 const [drafts,setDrafts]=useState({});
 const [seconds,setSeconds]=useState(25*60);
 const [running,setRunning]=useState(false);
 const [duration,setDuration]=useState(25);
 useEffect(()=>{if(!running)return;const id=setInterval(()=>setSeconds(v=>{if(v<=1){setRunning(false);return 0;}return v-1;}),1000);return()=>clearInterval(id);},[running]);
 const records=data.featureItems||{};
 function add(key){const value=(drafts[key]||'').trim();if(!value)return;update({featureItems:{...records,[key]:[{id:Date.now(),text:value,date:new Date().toLocaleDateString()},...(records[key]||[])]}});setDrafts(d=>({...d,[key]:''}));notify('Saved to Novaforge');}
 function remove(key,id){update({featureItems:{...records,[key]:(records[key]||[]).filter(x=>x.id!==id)}});}
 function exportBackup(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='novaforge-backup.json';a.click();URL.revokeObjectURL(url);notify('Backup exported');}
 const time=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
 return <><SectionHead eyebrow="EXPAND YOUR SYSTEM" title="Novaforge Command Center" desc="Your extra tools in one place. Add entries and keep your plans together."/>
 <Card><div className="card-head"><div><span className="eyebrow">FOCUS MODE · ADVANCED TIMER</span><h3>Focus session</h3></div><Timer size={20}/></div><div className="timer-display">{time}</div><div className="timer-controls"><label>Minutes <input type="number" min="1" max="180" value={duration} disabled={running} onChange={e=>{const n=Math.max(1,Math.min(180,Number(e.target.value)||1));setDuration(n);setSeconds(n*60);}}/></label><button className="primary-btn" onClick={()=>{if(seconds===0)setSeconds(duration*60);setRunning(v=>!v)}}>{running?'Pause':'Start'}</button><button className="secondary-btn" onClick={()=>{setRunning(false);setSeconds(duration*60)}}>Reset</button></div><p className="muted">Use for study, music practice or a calm focus block. Take breaks when needed.</p></Card>
 <div className="feature-grid">{featureGroups.map(([name,desc,key])=><Card className="feature-card" key={key}><div className="card-head"><div><span className="eyebrow">NOVAFORGE TOOL</span><h3>{name}</h3></div><Sparkles size={18}/></div><p className="muted">{desc}</p>{key==='backup'?<button className="secondary-btn" onClick={exportBackup}>Export data backup</button>:key==='quickActions'?<div className="quick-action-row"><button className="secondary-btn" onClick={()=>window.dispatchEvent(new CustomEvent('novaforge-nav',{detail:'Tasks'}))}>Open tasks</button><button className="secondary-btn" onClick={()=>window.dispatchEvent(new CustomEvent('novaforge-nav',{detail:'Academy'}))}>Open academy</button></div>:key==='skillTree'?<button className="primary-btn" onClick={()=>window.dispatchEvent(new CustomEvent('novaforge-nav',{detail:'Skill Tree'}))}>Open Skill Tree <ArrowUpRight size={15}/></button>:<><div className="feature-entry"><input value={drafts[key]||''} onChange={e=>setDrafts(d=>({...d,[key]:e.target.value}))} placeholder={key==='habits'?'e.g. Read for 15 minutes':key==='goals'?'e.g. Learn a new piece':'Add an item or note…'} maxLength="180"/><button className="primary-btn" onClick={()=>add(key)}>Add</button></div><div className="feature-records">{(records[key]||[]).slice(0,5).map(item=><div className="feature-record" key={item.id}><span>{item.text}<small>{item.date}</small></span><button className="delete-btn" onClick={()=>remove(key,item.id)} aria-label="Remove entry"><Trash2 size={15}/></button></div>)}{!(records[key]||[]).length&&<small className="muted">Nothing saved yet.</small>}</div></>}</Card>)}</div>
 <p className="hint"><LockKeyhole size={15}/> Entries are stored locally on this device. Cloud backup/sync, video hosting and native Android home-screen widgets require additional services or native integration.</p></>;
}

function SettingsPage({data,update,newTheme,setNewTheme,addTheme}){
 const themes=[...defaultThemes,...data.customThemes];
 function exportDataBackup(){
  const backup={app:'Novaforge',backupVersion:1,createdAt:new Date().toISOString(),data};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download=`novaforge-backup-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function importDataBackup(event){
  const file=event.target.files?.[0];if(!file)return;
  try{
   if(file.size>5*1024*1024)throw new Error('Backup file is too large (maximum 5 MB).');
   const parsed=JSON.parse(await file.text());
   const restored=parsed?.app==='Novaforge'&&parsed?.data?parsed.data:parsed;
   if(!restored||typeof restored!=='object'||Array.isArray(restored))throw new Error('This is not a valid Novaforge backup.');
   if(!Array.isArray(restored.tasks)||!Number.isFinite(Number(restored.xp)))throw new Error('The backup is missing required Novaforge data.');
   if(!confirm('Import this backup? Your current Novaforge data will be replaced.'))return;
   const safe={...initial(),...restored,xp:Math.max(0,Number(restored.xp)||0),tasks:restored.tasks,history:Array.isArray(restored.history)?restored.history:[],customThemes:Array.isArray(restored.customThemes)?restored.customThemes:[],habits:Array.isArray(restored.habits)?restored.habits:[]};
   localStorage.setItem('novaforge-v1',JSON.stringify(safe));
   alert('Backup imported successfully. Novaforge will now reload.');location.reload();
  }catch(error){alert(error.message||'Could not import this backup.');}
  finally{event.target.value='';}
 }
 return <><SectionHead eyebrow="PERSONALIZE YOUR SPACE" title="Settings" desc="Tune the look and feel of Novaforge."/><Card><div className="card-head"><div><span className="eyebrow">APPEARANCE</span><h3>Choose a theme</h3></div><Palette size={20}/></div><div className="theme-grid">{themes.map(t=><button key={t.id} className={`theme-option ${data.theme===t.id?'chosen':''}`} onClick={()=>update({theme:t.id})}><span className="theme-swatch" style={{background:t.bg,borderColor:t.accent}}><i style={{background:t.accent}}/><i style={{background:t.text}}/></span><b>{t.name}</b>{data.theme===t.id&&<CheckCircle2 size={16}/>}</button>)}</div></Card><Card><div className="card-head"><div><span className="eyebrow">YOUR STYLE</span><h3>Create a custom theme</h3></div><Sparkles size={20}/></div><div className="theme-form"><label>Theme name<input value={newTheme.name} onChange={e=>setNewTheme({...newTheme,name:e.target.value})}/></label>{[['Background','bg'],['Cards','panel'],['Text','text'],['Accent','accent']].map(([label,key])=><label key={key}>{label}<input type="color" value={newTheme[key]} onChange={e=>setNewTheme({...newTheme,[key]:e.target.value})}/></label>)}</div><div className="theme-preview" style={{background:newTheme.bg,color:newTheme.text,borderColor:newTheme.accent}}><b>{newTheme.name||'My theme'}</b><small>Preview · Novaforge</small><span style={{background:newTheme.accent}}/></div><button className="primary-btn" onClick={addTheme}><Plus size={16}/> Save and apply theme</button></Card><Card><div className="card-head"><div><span className="eyebrow">APP PREFERENCES</span><h3>Data & privacy</h3></div><LockKeyhole size={19}/></div><p className="muted">Your tasks, XP, themes, notes and preferences are saved on this device. Export a backup before changing or reinstalling the app.</p><div className="quick-action-row"><button className="primary-btn" onClick={exportDataBackup}><ArrowUpRight size={16}/> Export backup</button><label className="secondary-btn" style={{display:'inline-flex',alignItems:'center',gap:8,cursor:'pointer'}}> <NotebookPen size={16}/> Import backup<input type="file" accept=".json,application/json" onChange={importDataBackup} style={{display:'none'}}/></label></div><p className="hint">Keep the exported JSON file somewhere safe. Importing a backup replaces the data currently stored in this app.</p><button className="secondary-btn danger" onClick={()=>{if(confirm('Reset all Novaforge data on this device?')){localStorage.removeItem('novaforge-v1');location.reload()}}}><RotateCcw size={15}/> Reset app data</button></Card></>;
}
createRoot(document.getElementById('root')).render(<App/>);
