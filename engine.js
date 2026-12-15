/* Huddle engine: teams, rosters, formations, plays, defense, coach analysis */
const TEAMS=[["Arizona","Cardinals","#97233F","#FFB612"],["Atlanta","Falcons","#A71930","#101820"],["Baltimore","Ravens","#241773","#9E7C0C"],["Buffalo","Bills","#00338D","#C60C30"],["Carolina","Panthers","#0085CA","#101820"],["Chicago","Bears","#0B162A","#C83803"],["Cincinnati","Bengals","#FB4F14","#101820"],["Cleveland","Browns","#311D00","#FF3C00"],["Dallas","Cowboys","#003594","#869397"],["Denver","Broncos","#FB4F14","#002244"],["Detroit","Lions","#0076B6","#B0B7BC"],["Green Bay","Packers","#203731","#FFB612"],["Houston","Texans","#03202F","#A71930"],["Indianapolis","Colts","#002C5F","#A2AAAD"],["Jacksonville","Jaguars","#006778","#D7A22A"],["Kansas City","Chiefs","#E31837","#FFB81C"],["Las Vegas","Raiders","#101010","#A5ACAF"],["Los Angeles","Chargers","#0080C6","#FFC20E"],["Los Angeles","Rams","#003594","#FFA300"],["Miami","Dolphins","#008E97","#FC4C02"],["Minnesota","Vikings","#4F2683","#FFC62F"],["New England","Patriots","#002244","#C60C30"],["New Orleans","Saints","#101820","#D3BC8D"],["New York","Giants","#0B2265","#A71930"],["New York","Jets","#125740","#FFFFFF"],["Philadelphia","Eagles","#004C54","#A5ACAD"],["Pittsburgh","Steelers","#101820","#FFB612"],["San Francisco","49ers","#AA0000","#B3995D"],["Seattle","Seahawks","#002244","#69BE28"],["Tampa Bay","Buccaneers","#D50A0A","#34302B"],["Tennessee","Titans","#0C2340","#4B92DB"],["Washington","Commanders","#5A1414","#FFB612"]];
const lum=h=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
const txt=h=>lum(h)>.35?'#111':'#fff';
const accOf=i=>{const [,,p,s]=TEAMS[i];return lum(s)>.1?s:lum(p)>.1?p:'#e8ecf0'};
const tn=i=>TEAMS[i][1];
/* ESPN's team codes (the 500-dark logos are drawn for a dark background, so the Giants and Jets stay visible), in TEAMS order, and its image resizer: a 500px logo or a full headshot is far more than a chip needs. */
const ESPN='ari atl bal buf car chi cin cle dal den det gb hou ind jax kc lv lac lar mia min ne no nyg nyj phi pit sf sea tb ten wsh'.split(' ');
const ECDN='https://a.espncdn.com/combiner/i?img=/i/';
const logoUrl=(i,w=100)=>`${ECDN}teamlogos/nfl/500-dark/${ESPN[i]}.png&w=${w}&h=${w}`;
const shotUrl=id=>`${ECDN}headshots/nfl/players/full/${id}.png&w=200&h=146`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* rosters: [name, group, jersey, depthRank, pos] */
const ROS=i=>(window.HD&&HD.ros[i])||[];
const byGrp=(i,gs)=>ROS(i).filter(r=>gs.includes(r[1])).sort((a,b)=>a[3]-b[3]);
const jersey=(i,name)=>{const r=ROS(i).find(x=>x[0]==name);return r?r[2]:''};
const espnId=(i,name)=>{const r=name&&ROS(i).find(x=>x[0]==name);return r&&r[5]||''};
const SLOT={QB:'Quarterback',RB:'Running back',FB:'Fullback / 2nd back',X:'Receiver X (left)',Z:'Receiver Z (right)',S:'Slot receiver',S2:'2nd slot receiver',TE:'Tight end',T2:'2nd tight end',T3:'3rd tight end'};
const SLOTG={QB:['QB'],RB:['RB'],FB:['RB'],X:['WR'],Z:['WR'],S:['WR'],S2:['WR'],TE:['TE'],T2:['TE'],T3:['TE']};
function realDepth(i){
 const d={},q=byGrp(i,['QB']),rb=byGrp(i,['RB']),wr=byGrp(i,['WR']),te=byGrp(i,['TE']);
 const rbs=rb.filter(r=>r[4]!='FB'),fb=rb.find(r=>r[4]=='FB');
 if(q[0])d.QB=q[0][0];if(rbs[0])d.RB=rbs[0][0];d.FB=(fb||rbs[1]||[])[0];
 ['X','Z','S','S2'].forEach((k,j)=>{if(wr[j])d[k]=wr[j][0]});['TE','T2','T3'].forEach((k,j)=>{if(te[j])d[k]=te[j][0]});
 return d;
}
const TAG={QB:'QB',RB:'RB',FB:'FB',X:'WR',Z:'WR',S:'WR',S2:'WR',TE:'TE',T2:'TE',T3:'TE'};
const SPEED={QB:50,RB:74,FB:64,X:80,Z:80,S:78,S2:78,TE:68,T2:66,T3:64};

/* coverages */
const COVN={c2:'Cover 2',c3:'Cover 3',c4:'Cover 4',man:'Cover 1 (man)',blitz:'Cover 0 blitz'};
const COVL={
 blitz:{name:'Cover 0 blitz',tell:'No safety deep. Everybody creeps up close to the line.',what:'Every defender covers one receiver man-to-man, and extra players rush the quarterback. Nobody is deep to help.',beat:'Throw it fast: slants, hitches and screens. If your receiver beats his man, nobody is left to stop him!',strong:'Gets to the QB fast and blows up slow plays.',weak:'Quick throws and screens. One missed tackle can be a touchdown.'},
 man:{name:'Cover 1 (man)',tell:'One safety deep in the middle. Cornerbacks walk right up on the receivers.',what:'Each defender follows one receiver wherever he goes. One safety stays deep in the middle as the last line of help.',beat:'Make defenders chase. Crossing routes, slants and mesh make them run into traffic.',strong:'Tight coverage on every receiver.',weak:'Crossing routes and fast receivers who can shake their man.'},
 c2:{name:'Cover 2',tell:'Two safeties deep, one on each half. Cornerbacks stay shallow near the sidelines.',what:'Two safeties split the deep field in half. Cornerbacks guard the short areas by the sideline (the flats). Linebackers guard the short middle.',beat:'Attack the holes: the corner route behind the cornerback, or the deep middle between the two safeties (Smash, Post, Seams).',strong:'Short passes to the sideline and deep balls down the sideline.',weak:'The deep middle and the back corners of the field. Runs too, since the safeties are far away.'},
 c3:{name:'Cover 3',tell:'One safety deep in the middle. Cornerbacks back up to play deep.',what:'Three defenders split the deep field into thirds: two cornerbacks and one safety. Four defenders guard the short areas underneath.',beat:'Throw to the seams between the deep thirds, or flood one side. Curl-flat makes one defender guard two receivers.',strong:'Deep passes and runs, with 8 defenders close enough to help.',weak:'Seams, flats and curls underneath.'},
 c4:{name:'Cover 4 (quarters)',tell:'Two safeties deep AND cornerbacks deep. Lots of defenders far back.',what:'Four defenders each guard a deep quarter of the field. Only three defenders cover the short areas.',beat:'Stay short and middle: hitches, curls, digs, flats. Running the ball works too.',strong:'Stopping deep passes. Very hard to throw over the top.',weak:'Short passes and runs, since there are fewer guys up close.'}
};

/* formations & plays */
const FORMS={
 f11:{lv:1,name:'Shotgun',pers:'11',desc:'11 personnel: 1 running back, 1 tight end, 3 receivers. The QB stands back so he can see the whole field.',p:{QB:[266,52],RB:[302,54],X:[46,12],S:[400,20],Z:[488,20],TE:[198,12]}},
 f21:{lv:1,name:'I-Form',pers:'21',desc:'21 personnel: 2 backs in a line, 1 tight end, 2 receivers. Built to run the ball hard.',p:{QB:[266,26],FB:[266,56],RB:[266,86],X:[46,12],Z:[488,20],TE:[334,12]}},
 f12:{lv:2,name:'Singleback',pers:'12',desc:'12 personnel: 1 back, 2 tight ends, 2 receivers. Run or pass, and the defense can’t tell which.',p:{QB:[266,26],RB:[266,74],X:[46,12],Z:[488,20],TE:[334,12],T2:[198,12]}},
 f20:{lv:2,name:'Split Backs',pers:'20',desc:'20 personnel: 2 running backs side by side, no tight end, 3 receivers.',p:{QB:[266,26],FB:[230,64],RB:[302,64],X:[46,12],S:[140,20],Z:[488,20]}},
 fpi:{lv:2,name:'Pistol',pers:'11',desc:'11 personnel in the Pistol: the QB stands a little back and the running back lines up right behind him. Great for running AND passing.',p:{QB:[266,40],RB:[266,72],X:[46,12],S:[404,20],Z:[488,20],TE:[198,12]}},
 fgl:{lv:2,name:'Goal Line',pers:'22',desc:'22 personnel: 2 backs, 2 tight ends, 1 receiver. Big bodies for the last few yards.',p:{QB:[266,26],FB:[266,56],RB:[266,86],X:[60,12],TE:[334,12],T2:[198,12]}},
 f13:{lv:3,name:'Jumbo',pers:'13',desc:'13 personnel: 1 back, 3 tight ends, 1 receiver. Heavy power for short yardage and the goal line.',p:{QB:[266,26],RB:[266,74],X:[46,12],TE:[334,12],T2:[198,12],T3:[358,28]}},
 f10:{lv:3,name:'Spread',pers:'10',desc:'10 personnel: 1 back, no tight end, 4 receivers. Spreads the defense from sideline to sideline.',p:{QB:[266,52],RB:[232,54],X:[40,12],S:[130,20],S2:[404,20],Z:[494,20]}},
 fty:{lv:3,name:'Trips',pers:'11',desc:'11 personnel in Trips (3x1): three pass catchers on one side, one receiver all alone on the other.',p:{QB:[266,52],RB:[230,54],X:[46,12],TE:[380,14],S:[432,20],Z:[492,20]}},
 fe0:{lv:3,name:'Empty',pers:'10',desc:'10 personnel, Empty: nobody in the backfield. The running back lines up as a receiver and five players run routes.',p:{QB:[266,52],X:[40,12],S:[124,20],RB:[350,20],S2:[420,20],Z:[494,20]}},
 fwc:{lv:3,snap:'RB',name:'Wildcat',pers:'21',desc:'Wildcat: the running back takes the snap and the QB lines up out wide. Run plays only, with an extra blocker.',p:{RB:[266,52],FB:[302,56],QB:[430,20],X:[46,12],Z:[494,20],TE:[334,12]}}
};
const L=400,W=533,H=520,BSP=300;
const cl=x=>Math.round(Math.max(16,Math.min(517,x)));
/* t may carry a side, 'flat:-1', to send a route to the other side of the field */
function route(t,[x,dy],side){
 const s=side||(x<266?-1:1),i=-s;
 return ({go:[[x,-300]],seam:[[x+i*14,-120],[x+i*14,-300]],slant:[[x,-28],[cl(x+i*110),-95]],out:[[x,-100],[cl(x+s*80),-100]],dig:[[x,-110],[cl(x+i*160),-110]],post:[[x,-110],[cl(x+i*120),-250]],corner:[[x,-100],[cl(x+s*100),-190]],curl:[[x,-110],[x+i*12,-94]],hitch:[[x,-50],[x+i*4,-42]],flat:[[cl(x+s*40),dy-12],[cl(x+s*150),-25]],drag:[[x+i*20,-18],[cl(x+i*300),-28]],cross:[[x,-60],[cl(x+i*300),-160]],wheel:[[cl(x+s*70),dy-6],[cl(x+s*110),-60],[cl(x+s*110),-260]],check:[[cl(x+s*40),dy-14],[cl(x+s*70),-30]],swing:[[cl(x+s*110),dy-10]],block:[[x,dy-6]],pro:[[x,dy+6]],out5:[[x,-50],[cl(x+s*60),-50]],comeback:[[x,-150],[cl(x+s*20),-125]],
  stick:[[x,-60],[cl(x+s*8),-54]],bubble:[[cl(x+s*24),dy+14],[cl(x+s*90),dy+8]],screen:[[cl(x+s*34),dy+8,.5],[cl(x+s*100),Math.min(dy+2,22)]]})[t]||[];
}
function rtOf(v,pos){if(Array.isArray(v))return v.map(a=>a.slice());const [t,sd]=String(v).split(':');return route(t,pos,sd?+sd:0)}
function runPaths(F,sp){
 const P=F.p,d=sp.dir||1,r={},c=sp.to,[x,dy]=P[c],k=sp.run;
 r[c]=({dive:[[x+d*8,-20]],zone:[[x+d*34,dy-30],[x+d*44,-30],[x+d*36,-160]],power:[[x+d*20,dy-20],[266+d*56,-6],[266+d*66,-160]],toss:[[266+d*90,40],[266+d*190,2],[cl(266+d*205),-200]],counter:[[x-d*22,dy-6],[266+d*28,4],[266+d*38,-160]],draw:[[x,dy-2,.9],[x+d*6,-160]],sneak:[[266,-12]],qbdraw:[[266,dy+10,.9],[266+d*10,-160]],
  sweep:[[x+d*30,dy-12],[266+d*140,-2],[cl(266+d*162),-60],[cl(266+d*164),-200]],stretch:[[x+d*46,dy-18],[266+d*120,-8],[cl(266+d*136),-170]],iso:[[x+d*4,dy-30],[266+d*12,-10],[266+d*14,-160]]})[k]||[];
 for(const p in P){if(p==c||r[p])continue;const [px,pdy]=P[p];
  if(p=='QB'&&!F.snap)r.QB=k=='toss'?[[266+d*14,pdy+6]]:[[266+d*10,pdy+8]];
  else if(p=='FB')r.FB=[[266+d*40,10],[266+d*58,-24]];
  else if(TAG[p]=='TE')r[p]=[[px+d*6,2]];
  else if(TAG[p]=='WR'||p=='QB')r[p]=[[px,pdy-14]];
  else r[p]=[[px+d*20,pdy-10]];}
 return r;
}
const AT={dive:.5,zone:.55,power:.6,toss:.4,counter:.6,draw:1.0,sneak:0,qbdraw:1.0,sweep:.4,stretch:.5,iso:.55};
/* each play: n name, t run|pass|rpo, to ball carrier or target, d one line for a 7-year-old,
   lv the level that unlocks it (never below its formation's), pa play action, boot QB rolls that way (1 right, -1 left),
   pos moved starting spots (a receiver already in motion), at a set handoff or throw time, rt routes (a route name or raw points). */
const BOOK={
 f11:[{n:'Inside Zone',t:'run',to:'RB',run:'zone',dir:-1,d:'Follow your blockers and pick the hole that opens.'},{n:'HB Draw',t:'run',to:'RB',run:'draw',dir:-1,d:'Look like a pass, then hand it off late.'},{n:'Outside Toss',t:'run',to:'RB',run:'toss',dir:1,d:'Pitch it to the back and race to the sideline.'},
  {n:'Slants',t:'pass',to:'S',rt:{X:'slant',S:'slant',Z:'slant',TE:'flat',RB:'check'},d:'Everybody cuts in fast. Quick throw!'},{n:'Four Verticals',t:'pass',to:'S',rt:{X:'go',S:'seam',Z:'go',TE:'seam',RB:'check'},d:'Four guys run deep. Somebody gets behind the defense.'},{n:'Curl Flats',t:'pass',to:'Z',rt:{X:'curl',Z:'curl',S:'flat',TE:'curl',RB:'check'},d:'One stops short, one runs to the sideline. The defender can’t take both.'},
  {n:'Bubble Screen',t:'pass',to:'S',rt:{S:'bubble',Z:'block',X:'go',TE:'drag',RB:'pro'},d:'Quick toss to the slot. The outside guy blocks for him.'},
  {n:'Stick',t:'pass',to:'S',rt:{S:'stick',Z:'go',RB:'flat',X:'slant',TE:'drag'},d:'The slot sits down at 6 yards. The back runs to the flat.'},
  {n:'Mesh',t:'pass',lv:2,to:'S',rt:{S:'drag',TE:'drag',X:'go',Z:'corner',RB:'check'},d:'Two receivers cross like a zipper.'},
  {n:'Smash',t:'pass',lv:2,to:'S',rt:{Z:'hitch',S:'corner',X:'curl',TE:'seam',RB:'check'},d:'Short route under, corner route over. High-low!'},
  {n:'Flood',t:'pass',lv:2,to:'S',rt:{Z:'go',S:'out',RB:'flat',X:'post',TE:'drag'},d:'Three receivers on one side: deep, middle and short.'},
  {n:'Counter Left',t:'run',lv:2,to:'RB',run:'counter',dir:-1,d:'Step right, then cut back left.'},
  {n:'Jet Sweep',t:'run',lv:2,to:'Z',run:'jet',dir:-1,at:.85,pos:{Z:[360,24]},rt:{Z:[[300,28],[200,26],[90,0],[70,-180]]},d:'The receiver runs across at full speed and grabs the handoff.'},
  {n:'RB Screen',t:'pass',lv:2,to:'RB',at:1.5,rt:{RB:'screen',X:'go',Z:'hitch',S:'block'},d:'Let the rushers in, then flip it to the back behind them.'},
  {n:'PA Shot',t:'pass',lv:2,to:'Z',pa:1,rt:{Z:'post',X:'go',S:'hitch',TE:'drag'},d:'Fake the handoff, then throw it deep.'},
  {n:'End Around',t:'run',lv:3,to:'Z',run:'reverse',dir:-1,at:2.5,rt:{Z:[[400,46],[300,62],[190,50],[80,10],[64,-180]],RB:[[320,36],[346,12]]},d:'Trick play! Fake it right, then the receiver runs it back left.'}],
 f21:[{n:'HB Dive',t:'run',to:'RB',run:'dive',dir:1,d:'Hand off and run straight ahead. Simple and tough.'},{n:'Power O',t:'run',to:'RB',run:'power',dir:1,d:'A blocker pulls across to make a wall. Run behind him.'},{n:'Toss Left',t:'run',to:'RB',run:'toss',dir:-1,d:'Pitch it left and beat them to the edge.'},
  {n:'PA Post',t:'pass',to:'Z',pa:1,rt:{Z:'post',X:'go',TE:'drag'},d:'Fake the handoff, then throw deep down the middle.'},{n:'Hitches',t:'pass',to:'X',rt:{X:'hitch',Z:'hitch',TE:'seam',FB:'flat'},d:'Run 5 yards, turn around, catch it.'},{n:'Flood Right',t:'pass',to:'TE',rt:{Z:'go',TE:'out',FB:'flat',X:'post'},d:'Three receivers on one side at three depths.'},
  {n:'QB Sneak',t:'run',to:'QB',run:'sneak',d:'Need one yard? The QB pushes ahead behind the center.'},
  {n:'FB Dive',t:'run',to:'FB',run:'dive',dir:1,d:'Quick handoff to the fullback, right up the middle.'},
  {n:'Iso',t:'run',to:'RB',run:'iso',dir:1,d:'The fullback blasts the linebacker. Run right behind him.'},
  {n:'Sweep Right',t:'run',to:'RB',run:'sweep',dir:1,d:'Hand off and run wide behind the fullback.'},
  {n:'Quick Slants',t:'pass',to:'X',rt:{X:'slant',Z:'slant',TE:'flat',FB:'check'},d:'Both receivers cut in fast. Get it out quick!'},
  {n:'Curl Flat',t:'pass',to:'Z',rt:{Z:'curl',FB:'flat',X:'curl',TE:'seam'},d:'The receiver stops short and the fullback runs to the flat.'},
  {n:'Counter Right',t:'run',lv:2,to:'RB',run:'counter',dir:1,d:'Step left, then cut back right.'},
  {n:'I Draw',t:'run',lv:2,to:'RB',run:'draw',dir:1,d:'The QB drops back like a pass, then hands it off.'},
  {n:'Boot Left',t:'pass',lv:2,to:'TE',pa:1,boot:-1,rt:{TE:'cross',FB:'flat:-1',X:'comeback',Z:'post'},d:'Fake right, the QB rolls left and finds the tight end.'},
  {n:'TE Screen',t:'pass',lv:2,to:'TE',at:1.4,rt:{TE:'screen',X:'go',Z:'hitch'},d:'The tight end slips out behind the rushers for a short catch.'}],
 f12:[{n:'Inside Zone Right',t:'run',to:'RB',run:'zone',dir:1,d:'Follow your blockers and pick a hole on the right.'},{n:'Counter',t:'run',to:'RB',run:'counter',dir:-1,d:'Step one way, then cut back the other way.'},{n:'Stretch Left',t:'run',to:'RB',run:'toss',dir:-1,d:'Run wide and look for a crease.'},
  {n:'Y Cross',t:'pass',to:'TE',rt:{TE:'cross',X:'post',Z:'curl',T2:'flat',RB:'check'},d:'The tight end runs across the whole field.'},{n:'Smash',t:'pass',to:'TE',rt:{Z:'hitch',TE:'corner',X:'hitch',T2:'corner',RB:'check'},d:'Short route under, corner route over. High-low!'},{n:'TE Seams',t:'pass',to:'T2',rt:{TE:'seam',T2:'seam',X:'post',Z:'go',RB:'check'},d:'Both tight ends race up the middle.'},
  {n:'QB Sneak',t:'run',to:'QB',run:'sneak',d:'Need one yard? The QB pushes ahead behind the center.'},
  {n:'Power Right',t:'run',to:'RB',run:'power',dir:1,d:'Two tight ends and a pulling guard make a wall. Run behind it.'},
  {n:'HB Draw',t:'run',to:'RB',run:'draw',dir:1,d:'Look like a pass, then hand it off late.'},
  {n:'Toss Right',t:'run',to:'RB',run:'toss',dir:1,d:'Pitch it right and race the defense to the edge.'},
  {n:'Curl Flat',t:'pass',to:'Z',rt:{Z:'curl',TE:'flat',X:'dig',T2:'seam',RB:'check'},d:'The receiver stops short, the tight end runs to the flat.'},
  {n:'Stick',t:'pass',to:'TE',rt:{TE:'stick',RB:'flat',Z:'go',X:'slant',T2:'drag'},d:'The tight end sits down at 6 yards. Easy catch!'},
  {n:'Boot Right',t:'pass',to:'T2',pa:1,boot:1,rt:{T2:'cross',TE:'flat',Z:'go',X:'post'},d:'Fake left, the QB rolls right. A tight end comes across to him.'},
  {n:'RB Screen',t:'pass',to:'RB',at:1.5,rt:{RB:'screen',X:'go',Z:'hitch'},d:'Let the rushers in, then flip it to the back behind them.'},
  {n:'PA Shot',t:'pass',to:'X',pa:1,rt:{X:'post',Z:'go',TE:'drag',T2:'flat'},d:'Fake the run so the safety steps up, then throw over him.'}],
 f20:[{n:'Dive Right',t:'run',to:'RB',run:'dive',dir:1,d:'Quick handoff straight ahead.'},{n:'Split Draw',t:'run',to:'FB',run:'draw',dir:-1,d:'Look like a pass, then hand it off late.'},{n:'Toss Left',t:'run',to:'FB',run:'toss',dir:-1,d:'Pitch it left and beat them to the edge.'},
  {n:'Mesh',t:'pass',to:'S',rt:{S:'drag',Z:'drag',X:'go',RB:'check',FB:'check'},d:'Two receivers cross like a zipper.'},{n:'RB Wheel',t:'pass',to:'RB',rt:{RB:'wheel',X:'post',S:'seam',Z:'curl'},d:'The back runs out, then turns up the sideline.'},{n:'Drive',t:'pass',to:'Z',rt:{S:'drag',Z:'dig',X:'go',RB:'flat'},d:'A short drag under a deeper in-route.'},
  {n:'Counter Left',t:'run',to:'RB',run:'counter',dir:-1,d:'Step right, then cut back left behind the other back.'},
  {n:'Sweep Right',t:'run',to:'RB',run:'sweep',dir:1,d:'Hand off and run wide to the right.'},
  {n:'Slants',t:'pass',to:'S',rt:{X:'slant',S:'slant',Z:'slant',RB:'check',FB:'check'},d:'Everybody cuts in fast. Quick throw!'},
  {n:'Flood Left',t:'pass',to:'S',rt:{X:'go',S:'out',FB:'flat',Z:'dig',RB:'pro'},d:'Three receivers on the left: deep, middle and short.'},
  {n:'Smash Left',t:'pass',to:'S',rt:{X:'hitch',S:'corner',Z:'go',FB:'check',RB:'pro'},d:'Short route under, corner route over, on the left.'},
  {n:'FB Screen',t:'pass',to:'FB',at:1.5,rt:{FB:'screen',X:'go',Z:'hitch',S:'block'},d:'Let the rushers in, then flip it to the fullback.'}],
 fpi:[{n:'Inside Zone',t:'run',to:'RB',run:'zone',dir:-1,d:'Follow your blockers and pick the hole that opens.'},
  {n:'Power Left',t:'run',to:'RB',run:'power',dir:-1,d:'A blocker pulls across to make a wall. Run behind him.'},
  {n:'Pistol Draw',t:'run',to:'RB',run:'draw',dir:-1,d:'Look like a pass, then hand it off late.'},
  {n:'Stretch Left',t:'run',to:'RB',run:'stretch',dir:-1,d:'Run wide and cut up when you see a crease.'},
  {n:'Zone Read RPO',t:'rpo',to:'RB',alt:'S',run:'zone',dir:-1,rt:{S:'slant',Z:'go',X:'go'},d:'The QB watches one defender: hand it off or throw the slant.'},
  {n:'Four Verticals',t:'pass',to:'S',rt:{X:'go',S:'seam',Z:'go',TE:'seam',RB:'check'},d:'Four guys run deep. Somebody gets behind the defense.'},
  {n:'Y-Cross',t:'pass',to:'TE',rt:{TE:'cross',X:'go',Z:'comeback',S:'hitch',RB:'check'},d:'The tight end runs across the field under the deep guys.'},
  {n:'Smash',t:'pass',to:'S',rt:{Z:'hitch',S:'corner',X:'go',TE:'drag',RB:'check'},d:'Short route under, corner route over. High-low!'},
  {n:'Curl Flat',t:'pass',to:'Z',rt:{Z:'curl',S:'flat',X:'curl',TE:'seam',RB:'check'},d:'One stops short, one runs to the sideline.'},
  {n:'Boot Left',t:'pass',to:'S',pa:1,boot:-1,rt:{TE:'flat',S:'cross',X:'comeback',Z:'post'},d:'Fake right, the QB rolls left. The slot comes across to him.'}],
 fgl:[{n:'QB Sneak',t:'run',to:'QB',run:'sneak',d:'Need one yard? The QB pushes ahead behind the center.'},
  {n:'FB Dive',t:'run',to:'FB',run:'dive',dir:1,d:'Quick handoff to the fullback, right up the middle.'},
  {n:'Iso Right',t:'run',to:'RB',run:'iso',dir:1,d:'The fullback blasts the linebacker. Run right behind him.'},
  {n:'Power Right',t:'run',to:'RB',run:'power',dir:1,d:'A guard pulls across to make a wall. Run behind him.'},
  {n:'Goal Line Toss',t:'run',to:'RB',run:'toss',dir:1,d:'Pitch it wide and beat them to the pylon.'},
  {n:'Counter Left',t:'run',to:'RB',run:'counter',dir:-1,d:'Step right, then cut back left.'},
  {n:'Boot Right',t:'pass',to:'T2',pa:1,boot:1,rt:{TE:'flat',T2:'cross',X:'go'},d:'Fake the run, the QB rolls right. A tight end sneaks across to him.'},
  {n:'TE Pop',t:'pass',to:'TE',pa:1,rt:{TE:'seam',T2:'flat',X:'slant'},d:'Fake the run. The tight end pops open behind the linebackers.'},
  {n:'X Fade',t:'pass',to:'X',rt:{X:'go',T2:'flat',TE:'drag'},d:'Throw it high to the corner. Only your guy can catch it.'}],
 f13:[{n:'QB Sneak',t:'run',to:'QB',run:'sneak',d:'Need one yard? The QB dives behind the center.'},{n:'Power Right',t:'run',to:'RB',run:'power',dir:1,d:'Three tight ends make a wall. Run behind it.'},{n:'Jumbo Toss',t:'run',to:'RB',run:'toss',dir:-1,d:'Pitch it wide with big blockers in front.'},
  {n:'PA Boot',t:'pass',to:'T3',pa:1,boot:1,rt:{T3:'flat',TE:'drag',X:'post'},d:'Fake the run, roll right, and find the tight end in the flat.'},{n:'TE Seams',t:'pass',to:'TE',rt:{TE:'seam',T2:'seam',T3:'flat',X:'curl'},d:'The tight ends race up the middle.'},{n:'Goal Line Fade',t:'pass',to:'X',rt:{X:'go',TE:'flat'},d:'Throw it high to the corner of the end zone.'},
  {n:'HB Dive',t:'run',to:'RB',run:'dive',dir:1,d:'Hand off and run straight ahead. Simple and tough.'},
  {n:'Counter Left',t:'run',to:'RB',run:'counter',dir:-1,d:'Step right, then cut back left.'},
  {n:'Stretch Left',t:'run',to:'RB',run:'stretch',dir:-1,d:'Run wide behind the tight ends and cut up.'},
  {n:'HB Draw',t:'run',to:'RB',run:'draw',dir:1,d:'Look like a pass, then hand it off late.'},
  {n:'Boot Left',t:'pass',to:'TE',pa:1,boot:-1,rt:{T2:'flat',TE:'cross',X:'go'},d:'Fake right, roll left. A tight end sneaks across to him.'},
  {n:'Slant Flat',t:'pass',to:'X',rt:{X:'slant',T2:'flat',TE:'drag'},d:'The receiver cuts in, the tight end runs out. Quick throw!'}],
 f10:[{n:'QB Draw',t:'run',to:'QB',run:'qbdraw',dir:1,d:'The QB looks to pass, then runs it himself.'},{n:'RB Draw',t:'run',to:'RB',run:'draw',dir:1,d:'Look like a pass, then hand it off late.'},{n:'Bubble RPO',t:'rpo',to:'RB',alt:'S2',run:'zone',dir:1,rt:{S2:'swing',Z:'block',X:'go',S:'seam'},d:'The QB reads one defender: hand it off or throw the bubble.'},
  {n:'Four Verticals',t:'pass',to:'S2',rt:{X:'go',S:'seam',S2:'seam',Z:'go',RB:'check'},d:'Four guys run deep. Somebody gets behind the defense.'},{n:'Spread Mesh',t:'pass',to:'S',rt:{S:'drag',S2:'drag',X:'go',Z:'go',RB:'check'},d:'Two receivers cross like a zipper.'},{n:'Double Smash',t:'pass',to:'S2',rt:{X:'hitch',S:'corner',Z:'hitch',S2:'corner',RB:'check'},d:'Smash on both sides: short under, corner over.'},
  {n:'Slants',t:'pass',to:'S2',rt:{X:'slant',S:'slant',S2:'slant',Z:'slant',RB:'check'},d:'Four receivers cut in fast. Quick throw!'},
  {n:'Stick',t:'pass',to:'S',rt:{S:'stick',X:'go',RB:'flat',S2:'seam',Z:'curl'},d:'The slot sits down at 6 yards. The back runs to the flat.'},
  {n:'Bubble Screen',t:'pass',to:'S2',rt:{S2:'bubble',Z:'block',X:'go',S:'hitch',RB:'pro'},d:'Quick toss to the slot. The outside guy blocks for him.'},
  {n:'RB Screen',t:'pass',to:'RB',at:1.5,rt:{RB:'screen',X:'go',Z:'hitch',S:'block',S2:'block'},d:'Let the rushers in, then flip it to the back behind them.'},
  {n:'Drive',t:'pass',to:'S2',rt:{S:'drag',S2:'dig',Z:'go',X:'post',RB:'check'},d:'A short drag under a deeper in-route.'},
  {n:'Curl Flat',t:'pass',to:'Z',rt:{Z:'curl',S2:'flat',X:'curl',S:'flat',RB:'pro'},d:'Curl and flat on both sides. Pick the open one.'},
  {n:'Inside Zone',t:'run',to:'RB',run:'zone',dir:1,d:'Follow your blockers and pick the hole that opens.'}],
 fty:[{n:'Trips Flood',t:'pass',to:'S',rt:{Z:'go',S:'out',TE:'flat',X:'post',RB:'pro'},d:'Three on one side: deep, middle and short. Somebody’s open.'},
  {n:'Trips Smash',t:'pass',to:'S',rt:{Z:'hitch',S:'corner',TE:'seam',X:'dig',RB:'check'},d:'Short route under, corner route over. High-low!'},
  {n:'Four Verticals',t:'pass',to:'TE',rt:{X:'go',TE:'seam',S:'seam',Z:'go',RB:'check'},d:'Four guys run deep. Somebody gets behind the defense.'},
  {n:'Bubble Screen',t:'pass',to:'S',rt:{S:[[452,34],[498,28]],Z:'block',TE:'block',X:'slant',RB:'pro'},d:'Quick toss to the slot with two blockers in front.'},
  {n:'Mesh',t:'pass',to:'TE',rt:{TE:'drag',X:'drag',Z:'go',S:'corner',RB:'check'},d:'Two receivers cross like a zipper.'},
  {n:'Y-Cross',t:'pass',to:'TE',rt:{TE:'cross',X:'go',S:'curl',Z:'go',RB:'flat'},d:'The tight end runs across the field under the deep guys.'},
  {n:'Stick',t:'pass',to:'TE',rt:{TE:'stick',S:'flat',Z:'go',X:'slant',RB:'pro'},d:'The tight end sits down at 6 yards. Easy catch!'},
  {n:'Inside Zone',t:'run',to:'RB',run:'zone',dir:1,d:'Follow your blockers and pick the hole that opens.'},
  {n:'RB Draw',t:'run',to:'RB',run:'draw',dir:1,d:'Look like a pass, then hand it off late.'},
  {n:'Jet Sweep',t:'run',to:'X',run:'jet',dir:1,at:1.0,pos:{X:[180,24]},rt:{X:[[230,28],[330,26],[440,0],[460,-180]]},d:'The lonely receiver runs across and takes it to the crowded side.'}],
 fe0:[{n:'QB Draw',t:'run',to:'QB',run:'qbdraw',dir:1,d:'Five guys go out for passes, then the QB runs it himself.'},
  {n:'Slants',t:'pass',to:'S2',rt:{X:'slant',S:'slant',RB:'hitch',S2:'slant',Z:'slant'},d:'Everybody cuts in fast. Quick throw!'},
  {n:'Flood Right',t:'pass',to:'S2',rt:{Z:'go',S2:'out',RB:'flat',S:'dig',X:'go'},d:'Three receivers on the right: deep, middle and short.'},
  {n:'Mesh',t:'pass',to:'S',rt:{S:'drag',S2:'drag',X:'go',Z:'go',RB:'hitch'},d:'Two receivers cross like a zipper.'},
  {n:'Four Verticals',t:'pass',to:'S2',rt:{X:'go',S:'seam',S2:'seam',Z:'go',RB:'hitch'},d:'Four guys run deep and the back sits down underneath.'},
  {n:'Stick',t:'pass',to:'RB',rt:{RB:'stick',S2:'flat',Z:'go',X:'slant',S:'hitch'},d:'The back sits down at 6 yards. The slot runs to the flat.'},
  {n:'Bubble Screen',t:'pass',to:'S',rt:{S:'bubble',X:'block',RB:'hitch',S2:'go',Z:'go'},d:'Quick toss to the slot. The outside guy blocks for him.'},
  {n:'Drive',t:'pass',to:'S2',rt:{S:'drag',S2:'dig',X:'go',Z:'post',RB:'hitch'},d:'A short drag under a deeper in-route.'}],
 fwc:[{n:'Wildcat Power',t:'run',to:'RB',run:'power',dir:1,at:0,d:'The back takes the snap and runs behind the pulling guard.'},
  {n:'Wildcat Sweep',t:'run',to:'RB',run:'sweep',dir:1,at:0,d:'The back takes the snap and races to the right edge.'},
  {n:'Wildcat Iso',t:'run',to:'RB',run:'iso',dir:1,at:0,d:'The fullback blasts the linebacker. Run right behind him.'},
  {n:'Wildcat Dive',t:'run',to:'RB',run:'dive',dir:1,at:0,d:'Snap, then straight ahead. Fast and tough.'},
  {n:'Wildcat Counter',t:'run',to:'RB',run:'counter',dir:-1,at:0,d:'Step right, then cut back left.'}]
};
function pathLen(st,r){let l=0,a=st;for(const b of r){l+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b}return l}
function throwAt(F,to,r){const st=F[to],rt=r[to]||[];if(!st||!rt.length)return 1.6;const tot=pathLen(st,rt),last=rt.length>1?Math.hypot(rt[rt.length-1][0]-rt[rt.length-2][0],rt[rt.length-1][1]-rt[rt.length-2][1]):tot;return Math.min(3,Math.max(.75,(tot-.5*last)/(SPEED[to]||70)))}
function compile(f,sp,i){
 const F=FORMS[f],P={...F.p,...(sp.pos||{})},G={...F,p:P};let r={};
 if(sp.t!='pass')r=runPaths(G,sp);
 if(sp.rt)for(const k in sp.rt)if(P[k])r[k]=rtOf(sp.rt[k],P[k]);
 if(sp.t!='run'){for(const k in P){if(r[k]||k=='QB')continue;r[k]=TAG[k]=='WR'?route('block',P[k]):route('pro',P[k])}
  const qy=P.QB[1],b=sp.boot||0;
  if(sp.t=='pass')r.QB=b?[[266-b*14,qy+22],[266+b*100,qy+16],[266+b*130,qy+8]]:sp.pa?[[250,qy+8],[266,qy+36]]:[[266,qy+(qy<40?38:12)]];
  /* the fake: the back steps toward the line and stays home to block. Away from the bootleg when there is one. */
  if(sp.pa&&!(sp.rt&&sp.rt.RB)&&P.RB){const fd=b?-b:-1,[rx,ry]=P.RB;r.RB=[[266+fd*16,ry-24],[266+fd*24,ry-30]];if(Math.abs(r.RB[1][0]-rx)>56)r.RB=[[rx+fd*30,ry-24],[rx+fd*36,ry-30]]}}
 if(sp.t=='rpo')r.QB=[[266,P.QB[1]+4]];
 const p={id:f+i,f,n:sp.n,t:sp.t,to:sp.to,alt:sp.alt,run:sp.run,r,lv:Math.max(F.lv,sp.lv||1),desc:sp.d||''};
 if(sp.pos)p.pos={...sp.pos};if(sp.pa)p.pa=1;if(sp.boot)p.boot=sp.boot;
 p.at=sp.at!=null?sp.at:sp.t=='pass'?throwAt(P,sp.to,r)+(sp.pa?.5:0):sp.t=='rpo'?.6:AT[sp.run];
 return p;
}
/* the first 36 plays (the original six formations, six plays each) come first, so PLAYS[0..35] and the lessons that read them stay put */
const PLAYS=[];{const OG=['f11','f21','f12','f20','f13','f10'],later=[];for(const f in BOOK)BOOK[f].forEach((sp,i)=>(OG.includes(f)&&i<6?PLAYS:later).push(compile(f,sp,i)));PLAYS.push(...later)}

/* defense alignment + assignments. off: {key:{k,x,y}} */
function assign(defs,recs,mode){for(const r of recs){let b=null,m=1e9;for(const d of defs){if(d.mode)continue;const dd=Math.hypot(d.x-r.x,d.y-r.y);if(dd<m){m=dd;b=d}}if(b){b.mode=mode;b.m=r.k}}}
function mkDef(off,cov){
 const rec=Object.values(off).filter(p=>p.k!='QB'),byX=[...rec].sort((a,b)=>a.x-b.x),wl=byX[0],wr=byX[byX.length-1];
 const wrs=rec.filter(p=>TAG[p.k]=='WR'),free=rec.filter(p=>p!==wl&&p!==wr),slot=wrs.filter(p=>p!==wl&&p!==wr)[0];
 const hi1=cov=='c3'||cov=='man'||cov=='blitz',cbd=cov=='c4'||cov=='c3'?78:cov=='c2'?45:40;
 const D=[{r:'DL',x:204,y:L-10},{r:'DL',x:248,y:L-10},{r:'DL',x:284,y:L-10},{r:'DL',x:328,y:L-10},{r:'LB',x:206,y:L-(cov=='blitz'?28:55)},{r:'LB',x:300,y:L-(cov=='blitz'?28:60)},
  slot?{r:'NB',x:slot.x,y:L-50}:{r:'LB',x:360,y:L-55},{r:'CB',x:wl.x,y:L-cbd},{r:'CB',x:wr.x,y:L-cbd},
  hi1?{r:'S',x:266,y:L-190}:{r:'S',x:160,y:L-180},hi1?{r:'S',x:375,y:L-(cov=='blitz'?45:95)}:{r:'S',x:373,y:L-180}]
  .map(d=>({...d,hx:d.x,hy:d.y,sp:{DL:42,LB:60,NB:66,CB:70,S:70}[d.r]}));
 const [,,,,lb0,lb1,lb2,cb0,cb1,s0,s1]=D;
 D.slice(0,4).forEach(d=>d.mode='dl');
 const zone=(d,x,y)=>{d.mode='zone';d.zx=x;d.zy=L-y};
 if(cov=='c3'){zone(cb0,90,220);zone(cb1,443,220);zone(s0,266,235);const u=[lb0,lb1,lb2,s1].sort((a,b)=>a.x-b.x);[[80,60],[200,85],[332,85],[453,60]].forEach(([x,y],i)=>zone(u[i],x,y))}
 else if(cov=='c2'){zone(s0,140,225);zone(s1,393,225);zone(cb0,70,50);zone(cb1,463,50);[[180,90],[266,100],[352,90]].forEach(([x,y],i)=>zone([lb0,lb1,lb2][i],x,y))}
 else if(cov=='c4'){zone(cb0,70,215);zone(s0,200,235);zone(s1,333,235);zone(cb1,463,215);[[150,80],[266,90],[382,80]].forEach(([x,y],i)=>zone([lb0,lb1,lb2][i],x,y))}
 else{cb0.mode='man';cb0.m=wl.k;cb1.mode='man';cb1.m=wr.k;
  if(cov=='man'){zone(s0,266,235);assign([lb2,lb0,lb1,s1],free,'man');[lb0,lb1,lb2,s1].forEach(d=>{if(!d.mode)zone(d,266,70)})}
  else{assign([lb2,s0,s1],free,'man');[lb0,lb1,lb2].forEach(d=>{if(!d.mode){d.mode='rush';d.sp=56}});[s0,s1].forEach(d=>{if(!d.mode)zone(d,266,230)})}}
 return D;
}
const offFrom=F=>{const o={};for(const k in F)o[k]={k,x:F[k][0],y:L+F[k][1]};return o};

/* coach analysis */
const RN={go:'go route',seam:'seam',post:'post',corner:'corner',dig:'dig',out:'out',curl:'curl',hitch:'hitch',slant:'slant',drag:'drag',cross:'deep cross',flat:'flat',wheel:'wheel',screen:'screen'};
const SC={c3:{seam:5,flat:4,curl:4,wheel:4,dig:3,out:3,corner:3,drag:3,cross:3,hitch:3,screen:3,post:2,go:2,slant:2},
 c2:{corner:5,post:5,seam:4,cross:4,hitch:3,dig:3,drag:3,screen:3,wheel:3,go:2,out:2,curl:2,slant:2,flat:1},
 c4:{hitch:4,curl:4,dig:4,flat:4,drag:4,slant:3,out:3,screen:3,cross:3,wheel:3,post:2,corner:2,seam:1,go:1},
 man:{slant:5,drag:5,cross:5,out:4,wheel:4,dig:4,curl:3,hitch:3,go:3,post:3,corner:3,flat:3,screen:3,seam:2},
 blitz:{slant:5,hitch:5,screen:5,drag:4,flat:4,out:3,go:3,curl:2,post:2,seam:2,wheel:2,dig:1,corner:1,cross:1}};
const WHY={c3:'Cover 3 has three deep defenders. That leaves holes in the seams and short spots underneath.',c2:'Cover 2 has two safeties deep. The middle and the back corners open up.',c4:'Cover 4 puts four defenders deep, so short and middle routes are wide open.',man:'In man coverage each defender follows one player. Sharp cuts and crossing routes shake them loose.',blitz:'A blitz sends extra rushers. Get the ball out fast before they reach the QB.'};
function classify(st,pts){
 if(!pts.length)return'none';
 const all=[st,...pts];let len=0;for(let i=1;i<all.length;i++)len+=Math.hypot(all[i][0]-all[i-1][0],all[i][1]-all[i-1][1]);
 if(len<35)return'block';
 const depth=(L-Math.min(...all.map(a=>a[1])))/10,e=all[all.length-1],pv=all[all.length-2],ldx=e[0]-pv[0],ldy=e[1]-pv[1],tdx=e[0]-st[0];
 const inward=Math.sign(ldx)==Math.sign(266-st[0]);
 if(depth<1.5)return Math.abs(tdx)>60?'screen':'block';
 const f=all[1];if(Math.abs(f[0]-st[0])>40&&(L-f[1])/10<2&&depth>=15)return'wheel';
 if(ldy>0)return depth>=8?'curl':'hitch';
 const vert=Math.abs(ldy)>Math.abs(ldx)*1.6;
 if(depth>=18&&vert)return st[0]>110&&st[0]<423?'seam':'go';
 if(Math.abs(tdx)>200&&depth>=8)return'cross';
 if(depth>=14)return inward?'post':'corner';
 if(depth>=7&&depth<13&&inward&&ldy<0&&Math.abs(ldy)>Math.abs(ldx)*.35&&(L-f[1])/10<4)return'slant';
 if(depth>=7){if(Math.abs(ldx)>Math.abs(ldy))return inward?'dig':'out';return inward?'post':'corner'}
 if(Math.abs(tdx)>200)return'drag';
 if(st[1]>L+30&&!inward)return'flat';
 return inward?'slant':'flat';
}
function analyze(p,sit,N){
 N=N||(k=>TAG[k]);
 const F={...FORMS[p.f].p,...(p.pos||{})},st=k=>[F[k][0],L+F[k][1]],pts=k=>(p.r[k]||[]).map(a=>[a[0],L+a[1]]);
 const out=(p.t=='run'||p.t=='rpo')?runTake(p,F,st,pts,N):passTake(p,F,st,pts,N);
 if(sit){const w=out.warn;
  if(sit.down>=3&&sit.dist>=7&&out.kind=='run'&&p.run!='draw')w.unshift(`It's ${ord(sit.down)} and ${sit.dist}. Runs rarely get that far. Throw it past the yellow line!`);
  if(sit.dist<=2&&out.kind=='run')out.sit=`Short yardage (${sit.dist} to go): a strong run is a smart call.`;
  if(sit.ytg<=12&&out.kind=='pass'&&out.R&&out.R.some(r=>r.depth>sit.ytg+10))out.sit='Red zone: the field is short. Deep routes run out of room. Fades, slants and quick throws work best.';
  if(sit.down>=3&&sit.dist>=7&&out.kind=='pass'&&out.R&&!out.R.some(r=>r.depth>=sit.dist))w.unshift(`Every route stops short of the first down line (${sit.dist} yards). Somebody has to run past it!`)}
 return out;
}
const ord=n=>['','1st','2nd','3rd','4th'][n]||n+'th';
function passTake(p,F,st,pts,N){
 const R=[];
 for(const k in F){if(k=='QB')continue;const pp=pts(k),c=classify(st(k),pp);if(c=='block'||c=='none')continue;const e=pp[pp.length-1];R.push({k,c,ss:st(k)[0]<266?-1:1,end:e,depth:(L-Math.min(st(k)[1],...pp.map(a=>a[1])))/10})}
 const warn=[];
 if(!R.length)return{kind:'pass',R:[],warn:['Draw some routes! Touch a receiver and drag where you want him to run.'],best:null};
 const tot={},C=[],add=(k,t,hs)=>{if(!C.some(c=>c.k==k))C.push({k,t,hs:(hs||[]).map(r=>r.k)})};
 for(const cv in SC)tot[cv]=R.map(r=>SC[cv][r.c]||1).sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0);
 /* concepts, most specific first; the coach shows the first two */
 if(p.boot){tot.c3+=1;tot.man+=1;add('boot','Bootleg: the QB fakes one way and rolls out the other. Defenders chase the fake.',R.filter(r=>r.c=='cross'||r.c=='drag'))}
 else if(p.pa){tot.c3+=1;tot.man+=1;add('pa','Play action: the fake handoff pulls the linebackers up. Throw behind them.',R.filter(r=>r.depth>=10&&['post','seam','dig','cross','corner'].includes(r.c)))}
 const xs=R.filter(r=>r.c=='drag'||r.c=='cross');if(xs.length>=2&&new Set(xs.map(r=>r.ss)).size==2){tot.man+=4;add('mesh','Mesh: receivers cross like a zipper and man defenders get stuck in traffic.',xs)}
 for(const sd of [-1,1]){const sr=R.filter(r=>r.ss==sd),wide=sr.length?Math.max(...sr.map(r=>Math.abs(st(r.k)[0]-266))):0;
  if(sr.some(r=>r.c=='corner')&&sr.some(r=>['hitch','flat','out','curl'].includes(r.c))){tot.c2+=4;add('smash','Smash (high-low): the corner route goes over the cornerback while the short route holds him down.',sr.filter(r=>r.c=='corner'))}
  const sk=sr.filter(r=>r.c=='hitch'&&r.depth<=7&&Math.abs(st(r.k)[0]-266)<wide);if(sk.length&&sr.some(r=>r.c=='flat')){tot.c3+=2;tot.c4+=2;add('stick','Stick: one receiver sits down at 6 yards and one runs to the flat. The defender can only take one.',sk)}
  const lv=new Set(sr.map(r=>r.depth>=15?3:r.depth>=7?2:1));if(lv.size==3&&sr.length>=3){tot.c3+=4;add('flood','Flood: three receivers at three depths on one side. Somebody will be open.',sr.filter(r=>r.depth>=7&&r.depth<15))}}
 if(R.some(r=>r.c=='cross')&&R.some(r=>['go','seam','post'].includes(r.c))){tot.c3+=2;tot.man+=2;add('ycross','Y-Cross: the crosser runs under the deep defenders and over the linebackers.',R.filter(r=>r.c=='cross'))}
 if(R.some(r=>r.c=='drag')&&R.some(r=>r.c=='dig')){tot.c4+=2;tot.man+=1;add('drive','Drive: a shallow drag under a dig. The linebacker can only cover one of them.',R.filter(r=>r.c=='dig'))}
 for(const sd of [-1,1]){const sr=R.filter(r=>r.ss==sd);if(sr.some(r=>r.c=='curl')&&sr.some(r=>r.c=='flat')){tot.c3+=3;add('curlflat','Curl-flat: one defender can’t guard the curl and the flat at the same time.',sr.filter(r=>r.c=='curl'))}}
 if(R.some(r=>r.c=='screen')){tot.blitz+=3;add('screen','Screen: let them rush in, then throw behind them.',R.filter(r=>r.c=='screen'))}
 if(R.filter(r=>r.c=='slant').length>=2){tot.blitz+=2;tot.man+=2;add('slants','Slants: quick throws beat pressure.')}
 const deep=R.filter(r=>['go','seam','post'].includes(r.c)).length,fade=R.filter(r=>r.c=='go'&&Math.abs(st(r.k)[0]-266)>160);
 if(deep==1&&fade.length==1){tot.man+=2;tot.blitz+=1;add('fade','Fade: one-on-one down the sideline. Throw it high where only your receiver can get it.',fade)}
 if(deep>=4){tot.c3+=4;tot.c4-=2;add('verticals','Four Verticals: four receivers run deep, and three deep defenders can’t cover four.')}
 else if(deep>=3){tot.c3+=4;tot.c4-=2;add('verticals','Lots of deep routes. Three deep defenders can’t cover four.')}
 if(R.filter(r=>['hitch','curl','dig'].includes(r.c)).length>=2){tot.c4+=3;add('short','Short and middle routes sit down in front of deep defenders.')}
 const PRI=['boot','pa','screen','mesh','ycross','smash','stick','flood','drive','curlflat','fade','slants','verticals','short'];C.sort((a,b)=>PRI.indexOf(a.k)-PRI.indexOf(b.k));
 /* the receiver a concept is built to free gets a bonus, the lead concept's most */
 const hero={};C.forEach((c,i)=>c.hs.forEach(k=>{hero[k]=Math.max(hero[k]||0,i==0?2.5:1)}));
 const con=C.map(c=>c.t);
 const order=Object.keys(tot).sort((a,b)=>tot[b]-tot[a]),best=order.filter(c=>tot[c]>=tot[order[0]]-1).slice(0,2),worst=order[order.length-1];
 R.forEach(r=>r.sc=(SC[best[0]][r.c]||1)+r.depth*.02+(hero[r.k]||0));
 const prim=R.slice().sort((a,b)=>b.sc-a.sc)[0],pick=R.find(r=>r.k==p.to);
 const chk=R.filter(r=>r!==prim&&['flat','hitch','drag','screen','curl','slant'].includes(r.c)&&['RB','FB','TE','T2','T3'].includes(r.k))[0]||R.filter(r=>r!==prim&&r.depth<8)[0]||R.filter(r=>r!==prim&&r.depth<12).sort((a,b)=>a.depth-b.depth)[0];
 if(!Object.keys(F).some(k=>k!='QB'&&TAG[k]!='WR'&&!R.find(r=>r.k==k)))warn.push('Nobody stays in to block. If they blitz, throw it fast!');
 outer:for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++)if(Math.hypot(R[i].end[0]-R[j].end[0],R[i].end[1]-R[j].end[1])<40){warn.push(`${N(R[i].k)} and ${N(R[j].k)} end up in the same spot. Spread them out so one defender can’t cover both.`);break outer}
 if(!R.some(r=>r.depth>=12))warn.push('Everything is short. Add one deep route to keep the safeties back.');
 if(p.to&&!pick)warn.push(`The ball goes to ${N(p.to)}, but he isn’t running a route.`);
 return{kind:'pass',R,tot,best,worst,prim,pick,chk,con:con.slice(0,2),concepts:C.map(c=>c.k),warn};
}
function runTake(p,F,st,pts,N){
 const c=p.to,s0=st(c),pp=pts(c),all=[s0,...pp],e=all[all.length-1];
 const maxOut=Math.max(...all.map(a=>Math.abs(a[0]-266))),side=e[0]<236?-1:e[0]>296?1:0;
 const lat=all.slice(1).map((a,i)=>a[0]-all[i][0]).filter(v=>Math.abs(v)>12),cut=lat.length>1&&Math.sign(lat[0])!=Math.sign(lat[lat.length-1]);
 const wait=(p.r[c]||[]).some(a=>a[2]);
 const style=p.run=='sneak'||(c=='QB'&&!wait&&maxOut<30)?'sneak':wait?'draw':cut?'counter':maxOut>120?'outside':'inside';
 const B={inside:{b:['c2','c4'],w:'c3',why:'Inside runs hit fast between the tackles. Best when the defense plays two deep safeties and leaves fewer guys near the line.',bad:'an 8-man box crowding the line'},
  outside:{b:['c2','man'],w:'blitz',why:'Outside runs get the ball to the edge and race the defense to the sideline.',bad:'fast linebackers who beat you to the edge'},
  counter:{b:['man','blitz'],w:'c3',why:'The first step fakes one way. Fast defenders chase it, then the runner cuts back behind them.',bad:'a patient defense that stays home'},
  draw:{b:['blitz','c4'],w:'c3',why:'It looks like a pass. When the rushers run upfield, the runner slips right past them.',bad:'linebackers who sit and wait'},
  sneak:{b:['c2','c4'],w:'blitz',why:'The QB lunges behind the center. Perfect when you need 1 yard.',bad:'a stuffed middle'}}[style];
 const ws={};for(const k in F)if(['TE','T2','T3'].includes(k)||(k=='FB'&&c!='FB')){const sd=F[k][0]<266?-1:1;ws[sd]=(ws[sd]||0)+1}
 const strong=(ws[1]||0)>(ws[-1]||0)?1:(ws[-1]||0)>(ws[1]||0)?-1:0,warn=[];
 if(side&&strong&&side!=strong)warn.push('You’re running to the weak side, where there are fewer blockers. Only a fast back should try this.');
 if(pp.length&&e[1]>L)warn.push('The run never crosses the line. Draw it up past the blue line!');
 const lead=F.FB&&c!='FB'&&(p.r.FB||[]).some(a=>a[1]<10)?`Follow ${N('FB')}. He leads the way.`:'';
 const out={kind:'run',style,dir:side<0?'left':side>0?'right':'up the middle',carrier:c,best:B.b,worst:B.w,why:B.why,bad:B.bad,lead,warn};
 if(p.t=='rpo'){out.alt=p.alt;out.why='Run-Pass Option. The QB watches one linebacker. If he crashes on the run, throw it. If he stays back, hand it off.';out.best=['blitz','c3']}
 else if(p.run=='jet'){out.why='Jet sweep: the receiver is already running full speed when he grabs the handoff, so he beats the defense to the edge.';out.best=['man','blitz'];out.worst='c3'}
 else if(p.run=='reverse'){out.why='End around: everyone flows one way, then the receiver takes it back the other way. Fast defenders chase the fake.';out.best=['man','blitz'];out.worst='c3';out.bad='a defender who stays home on his side'}
 else if(FORMS[p.f]&&FORMS[p.f].snap==c)out.why='Wildcat: the running back takes the snap himself, so there’s one more blocker. '+out.why;
 return out;
}
/* how well a play fits a coverage, 0..1 */
function fit(p,cov){const a=analyze(p);if(a.kind=='run')return a.best.includes(cov)?.8:a.worst==cov?.15:.45;if(!a.tot)return 0;const v=Object.values(a.tot),mx=Math.max(...v),mn=Math.min(...v);return mx==mn?.5:(a.tot[cov]-mn)/(mx-mn)}
