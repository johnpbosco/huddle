/* Huddle: Football Trivia.
   Its own screen ("Trivia", after School) plus a "Play Trivia" card on Coach School.
   Reaches the app only through window.HUD. Reads engine.js globals TEAMS, logoUrl, esc.
   Saved state lives in HUD.store('trivia'):
     decks{cat:[ids]}  the shuffled pile left in each category (no repeats until a pile is used up)
     retry[{id,due}]   missed questions, back a couple of rounds later ("Try again!")
     seen{id:1}        every question he has answered at least once
     best{key:n}       best scores per mode
     daily{date,ids,done,score}
     rounds            rounds started (the clock the retry list runs on)
     mute              trivia sounds off */
(function(){
'use strict';
if(!window.HUD||typeof TEAMS==='undefined')return;

/* ---------- teams: the division table is the single source of truth ---------- */
const AB='ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LAR MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB TEN WAS'.split(' ');
const DIVS=[['AFC East','BUF MIA NE NYJ'],['AFC North','BAL CIN CLE PIT'],['AFC South','HOU IND JAX TEN'],['AFC West','DEN KC LV LAC'],
 ['NFC East','DAL NYG PHI WAS'],['NFC North','CHI DET GB MIN'],['NFC South','ATL CAR NO TB'],['NFC West','ARI LAR SF SEA']]
 .map(([n,s])=>[n,s.split(' ').map(a=>AB.indexOf(a))]);
const DIVOF=[];DIVS.forEach(([n,ts])=>ts.forEach(t=>DIVOF[t]=n));
const DIVN=DIVS.map(d=>d[0]);
const conf=t=>DIVOF[t].slice(0,3);
const rivals=t=>DIVS.find(d=>d[0]==DIVOF[t])[1].filter(u=>u!=t);
/* where each team plays. The 49ers and Commanders are left out on purpose. */
const STATE={ARI:'Arizona',ATL:'Georgia',BAL:'Maryland',BUF:'New York',CAR:'North Carolina',CHI:'Illinois',CIN:'Ohio',CLE:'Ohio',DAL:'Texas',DEN:'Colorado',
 DET:'Michigan',GB:'Wisconsin',HOU:'Texas',IND:'Indiana',JAX:'Florida',KC:'Missouri',LV:'Nevada',LAC:'California',LAR:'California',MIA:'Florida',MIN:'Minnesota',
 NE:'Massachusetts',NO:'Louisiana',NYG:'New Jersey',NYJ:'New Jersey',PHI:'Pennsylvania',PIT:'Pennsylvania',SEA:'Washington',TB:'Florida',TEN:'Tennessee'};
const STATE_WHY={BUF:'Buffalo is a city in New York State.',NYG:'The Giants play in New Jersey, right next to New York City.',NYJ:'The Jets play in New Jersey, right next to New York City.',
 SEA:'Seattle is in Washington State. (The Washington Commanders are a different team, far away.)',KC:'Kansas City, home of the Chiefs, is in Missouri.',
 NE:'New England is a part of the country. The Patriots play in Massachusetts.',CAR:'The Panthers play in Charlotte, North Carolina.',TEN:'The Titans play in Nashville, Tennessee.',
 ARI:'The Cardinals play near Phoenix, Arizona.',MIN:'The Vikings play in Minneapolis, Minnesota.',TB:'The Buccaneers play in Tampa, Florida.',GB:'Green Bay is a small city in Wisconsin.',
 LAR:'The Rams play in Los Angeles, California.',LAC:'The Chargers play in Los Angeles, California.',DAL:'The Cowboys play near Dallas, Texas.'};
const ALLSTATES=[...new Set(Object.values(STATE))];
const nick=t=>TEAMS[t][1],city=t=>TEAMS[t][0],full=t=>`${TEAMS[t][0]} ${TEAMS[t][1]}`;
const SF=AB.indexOf('SF'),WAS=AB.indexOf('WAS');

/* ---------- seeded random, so a question's set of answers is the same every time ---------- */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=typeof seed=='string'?hash(seed):seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const shuf=(arr,r=Math.random)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(r,pool,n)=>shuf(pool,r).slice(0,n);
const ALLT=[...Array(32).keys()];

/* colors: two swatches are far enough apart to tell the teams' colors apart */
const rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
const cd=(a,b)=>{const x=rgb(a),y=rgb(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
const pairD=(t,u)=>{const[,,p1,s1]=TEAMS[t],[,,p2,s2]=TEAMS[u];return Math.min(cd(p1,p2)+cd(s1,s2),cd(p1,s2)+cd(s1,p2))};
const farColors=(r,t,n)=>{const far=ALLT.filter(u=>u!=t&&pairD(t,u)>170);return pickN(r,far,n)};

/* ---------- the bank ---------- */
const CATS=[
 ['teams','Teams','#4f8cff'],['rules','Rules & Scoring','#ffb020'],['pos','Positions','#2ec4b6'],['off','Offense','#69be28'],
 ['def','Defense','#e05d5d'],['pen','Penalties & Refs','#f2d03b'],['coach','Coach Smarts','#b07cff'],['my','My Team','#ff7a3d']];
const CATL=Object.fromEntries(CATS.map(c=>[c[0],c[1]])),CATC=Object.fromEntries(CATS.map(c=>[c[0],c[2]]));

/* hand-written: [question, [right, wrong, wrong(, wrong)], why] or [statement, true|false, why] */
const H={
rules:[
 ['How many points is a touchdown?',['6','3','7','2'],'A touchdown is worth 6 points.'],
 ['How many points is a field goal?',['3','1','6','2'],'A field goal is worth 3 points.'],
 ['How many points is a safety?',['2','1','3','6'],'A safety is worth 2 points for the defense.'],
 ['After a touchdown, how many points is the extra point kick?',['1','2','3','6'],'The kick after a touchdown is worth 1 point.'],
 ['How many points is a two-point try?',['2','1','3','6'],'It is called a two-point try because it is worth 2.'],
 ['A touchdown plus the extra point kick is how many points?',['7','6','8','9'],'6 + 1 = 7.'],
 ['A touchdown plus a two-point try is how many points?',['8','7','6','9'],'6 + 2 = 8.'],
 ['Two field goals make how many points?',['6','3','4','7'],'3 + 3 = 6.'],
 ['How many players does each team have on the field?',['11','9','10','12'],'Each team plays 11 at a time.'],
 ['How many tries (downs) does the offense get to go 10 yards?',['4','3','5','2'],'You get 4 downs to go 10 yards.'],
 ['How many yards does the offense need for a first down?',['10','5','15','20'],'Go 10 yards and you get a new set of downs.'],
 ['How long is the field from one goal line to the other?',['100 yards','50 yards','80 yards','120 yards'],'The field is 100 yards between the goal lines.'],
 ['How deep is each end zone?',['10 yards','5 yards','15 yards','20 yards'],'Each end zone is 10 yards deep.'],
 ['Counting both end zones, how long is the whole field?',['120 yards','100 yards','110 yards','150 yards'],'100 yards of field plus two 10-yard end zones = 120.'],
 ['How many quarters are in a football game?',['4','2','3','5'],'A game has 4 quarters.'],
 ['How long is a quarter in an NFL game?',['15 minutes','10 minutes','20 minutes','30 minutes'],'NFL quarters are 15 minutes on the game clock.'],
 ['What comes after the 2nd quarter?',['Halftime','Overtime','The coin toss'],'Halftime is the break in the middle of the game.'],
 ['What happens if the score is tied when the 4th quarter ends?',['They play overtime','Both teams lose','The home team wins'],'A tie after 4 quarters means overtime.'],
 ['An NFL regular season game can end in a tie.',true,'If overtime ends and the score is still tied, it is a tie.'],
 ['How does each half of a game start?',['With a kickoff','With a punt','With a field goal'],'A kickoff starts each half.'],
 ['What decides which team gets the ball first?',['A coin toss','Rock, paper, scissors','The fans vote'],'The captains call heads or tails.'],
 ['How does a player ask for a fair catch?',['He waves one hand over his head','He jumps up and down','He claps two times'],'Waving a hand high means "I will catch it and not run."'],
 ['After a fair catch, the catcher can be tackled.',false,'Nobody can hit a player who calls a fair catch.'],
 ['After a fair catch, the player can run with the ball.',false,'A fair catch means he stops right there.'],
 ['A punt rolls into the end zone and stops. Where does the offense start?',['Their own 20-yard line','The 50-yard line','Their own 1-yard line'],'That is a touchback. The ball comes out to the 20.'],
 ['What is it called when a kick goes into the end zone and the player kneels down?',['A touchback','A safety','A touchdown'],'Kneeling in the end zone on a kick is a touchback.'],
 ['An incomplete pass stops the clock.',true,'When a pass hits the ground, the clock stops.'],
 ['How many timeouts does each team get each half?',['3','1','2','5'],'Each team gets 3 timeouts a half.'],
 ['What is a fumble?',['The runner drops the ball before he is down','A pass hits the ground','A kick goes out of bounds'],'Anyone can pick up a fumble, so hold on tight!'],
 ['What is an interception?',['A defender catches a pass','The QB gets tackled','A kick is blocked'],'The defense takes the ball by catching a pass.'],
 ['What is a sack?',['The QB is tackled behind the line before he throws','A long run','A missed field goal'],'A sack is a tackle on the quarterback before he can pass.'],
 ['What is a "pick six"?',['An interception run back for a touchdown','A six-yard pass','Six players blitzing'],'A pick is an interception, and six is the points.'],
 ['To score a touchdown, the ball has to cross the...',['Goal line','Sideline','50-yard line'],'Break the plane of the goal line with the ball and it is a touchdown.'],
 ['In the NFL, where is a two-point try snapped from?',['The 2-yard line','The 10-yard line','The 50-yard line'],'Two-point tries start at the 2-yard line.'],
 ['In the NFL, the extra point kick is snapped from the...',['15-yard line','2-yard line','40-yard line'],'The snap is at the 15, so it is about a 33-yard kick.'],
 ['After a safety, which team gets the ball?',['The team that scored the safety','The team that gave up the safety','Nobody, the game ends'],'The team that gave up the safety has to kick it away.'],
 ['For a field goal to count, the ball must go...',['Between the posts and over the bar','Under the bar','Into the stands'],'Over the crossbar and between the uprights.'],
 ['What does "1st and 10" mean?',['First try, 10 yards to go','First quarter, 10 minutes left','10 points ahead'],'The first number is the down. The second is yards to go.'],
 ['What does "3rd and 2" mean?',['Third try, 2 yards to go','Third quarter, 2 minutes left','Up by 3 with 2 to go'],'It is the 3rd down and the offense needs 2 more yards.'],
 ['A team can kick a field goal on any down.',true,'Teams usually kick on 4th down, but any down is allowed.'],
 ['On TV, what does the yellow line on the field show?',['Where the first down is','Where the end zone is','Where the coach stands'],'Get past the yellow line and it is a first down.'],
 ['What is the line of scrimmage?',['The line where the ball sits before a play','The line in the end zone','The line around the field'],'Both teams line up on their own side of the ball.'],
 ['Where are the goal posts in the NFL?',['At the back of the end zone','On the 50-yard line','On the goal line'],'NFL goal posts stand at the back line of each end zone.'],
 ['The offense can throw only one forward pass on a play.',true,'One forward pass per play, from behind the line.'],
 ['A player can throw a forward pass after he runs past the line of scrimmage.',false,'A forward pass must start behind the line of scrimmage.'],
 ['A player can toss the ball backward more than once in a play.',true,'Backward tosses (laterals) are allowed any time.'],
 ['What is the two-minute warning?',['A stop when 2 minutes are left in a half','A 2-minute timeout for injuries','A penalty for being slow'],'The clock stops at 2:00 in the 2nd and 4th quarters.'],
 ['What is a turnover?',['When the other team takes the ball away','When the QB turns around','A trick play'],'Fumbles and interceptions are turnovers.'],
 ['The offense does not make it on 4th down. What happens?',['The other team gets the ball there','The offense gets 4 more downs','The offense gets 3 points'],'That is called a turnover on downs.'],
 ['A coach throws a red flag on the field. What does it mean?',['He wants the refs to check a play again','He wants a timeout for water','He gives up'],'The red flag is a coach\'s challenge.'],
 ['What happens to the clock right after a touchdown?',['It stops','It keeps running','It goes back to 15:00'],'The clock stops after every score.'],
 ['A runner is down when his knee touches the ground after contact.',true,'Knee down after being touched means the play is over.'],
 ['A runner steps on the sideline while holding the ball. Is he in or out?',['Out of bounds','In bounds','It is a touchdown'],'The sideline itself counts as out of bounds.'],
 ['How many feet does an NFL receiver need in bounds for a catch?',['2','1','3'],'In the NFL, both feet must come down in bounds.'],
 ['Each half has how many quarters?',['2','1','3','4'],'4 quarters split into 2 halves.'],
],
pos:[
 ['Who throws most of the passes?',['Quarterback','Center','Kicker','Safety'],'The quarterback (QB) runs the offense and throws.'],
 ['Who takes handoffs and runs with the ball?',['Running back','Center','Punter'],'The running back (RB) carries the ball on run plays.'],
 ['Who snaps the ball to the quarterback?',['Center','Guard','Tight end'],'The center starts every play with the snap.'],
 ['How many offensive linemen are there?',['5','3','4','7'],'Center, 2 guards and 2 tackles = 5.'],
 ['What is the main job of an offensive lineman?',['Block','Catch passes','Kick'],'Linemen block to protect the QB and open holes.'],
 ['What is the main job of a wide receiver?',['Run routes and catch passes','Snap the ball','Kick field goals'],'Wide receivers (WR) get open and catch.'],
 ['Which player blocks AND catches passes?',['Tight end','Center','Punter'],'The tight end (TE) lines up near the line and does both.'],
 ['What does a fullback usually do?',['Block in front of the running back','Throw deep passes','Punt'],'The fullback clears the way for the runner.'],
 ['Who kicks field goals and extra points?',['Kicker','Punter','Quarterback'],'The kicker (K) handles field goals and extra points.'],
 ['Who kicks the ball away on 4th down?',['Punter','Kicker','Center'],'The punter (P) punts to push the other team back.'],
 ['Who snaps the ball on punts and field goals?',['Long snapper','Quarterback','Holder'],'The long snapper throws it back fast and far.'],
 ['On a field goal, who holds the ball for the kicker?',['The holder','The center','The coach'],'The holder catches the snap and sets it down.'],
 ['Who catches kickoffs and punts and runs them back?',['Returner','Lineman','Holder'],'The returner tries to bring the kick back for big yards.'],
 ['Who guards the wide receivers?',['Cornerbacks','Guards','Kickers'],'Cornerbacks (CB) cover the receivers.'],
 ['Who plays farthest back on defense, the last line of help?',['Safety','Defensive tackle','Center'],'Safeties play deep and stop the big plays.'],
 ['Which players line up in the middle, behind the defensive line?',['Linebackers','Cornerbacks','Wide receivers'],'Linebackers are the second level of the defense.'],
 ['What is the job of the defensive line?',['Rush the QB and stop runs','Catch passes','Punt'],'The big guys up front push into the backfield.'],
 ['Which of these players can catch a forward pass?',['Tight end','Center','Left guard','Right tackle'],'Receivers, tight ends and backs can catch passes. Linemen block.'],
 ['Which of these players can catch a forward pass?',['Running back','Center','Left tackle','Right guard'],'Backs can catch passes. Linemen block.'],
 ['Which of these players can catch a forward pass?',['Wide receiver','Center','Right tackle','Left guard'],'Catching is the wide receiver\'s main job.'],
 ['On a normal play, an offensive lineman can run out and catch a pass.',false,'Linemen are not allowed to catch normal passes.'],
 ['Who calls the play in the huddle on offense?',['Quarterback','Kicker','Center'],'The QB hears the play from the coach and tells the team.'],
 ['Which lineman protects a right-handed QB\'s back side?',['Left tackle','Center','Right guard'],'The QB can\'t see that side, so it\'s called the blind side.'],
 ['Where do the guards line up?',['Right next to the center','Out by the sideline','In the end zone'],'Center in the middle, guards next to him, tackles outside.'],
 ['Where do the offensive tackles line up?',['Outside the guards','Behind the QB','Next to the center'],'The tackles are the end men of the offensive line.'],
 ['Which number would an offensive lineman wear?',['74','12','88','23'],'Offensive linemen wear numbers in the 50s, 60s and 70s.'],
 ['Which number could a quarterback wear?',['12','55','72','99'],'Quarterbacks wear low numbers, from 0 to 19.'],
 ['How many offensive players must line up on the line of scrimmage?',['At least 7','At least 3','All 11'],'The rules say 7 or more on the line.'],
 ['In the shotgun, where does the QB stand?',['A few yards behind the center','Right behind the center','Out by the sideline'],'Standing back helps him see the whole field.'],
 ['What does "under center" mean?',['The QB takes the snap right from the center\'s hands','The QB lies on the ground','The center throws the pass'],'The QB stands right behind the center.'],
 ['Where does a slot receiver line up?',['Between the outside receiver and the line','Behind the QB','In the end zone'],'The slot is the space inside the outside receiver.'],
 ['Who has a speaker in his helmet to hear the coach call plays on offense?',['Quarterback','Center','Punter'],'The coach talks to the QB through his helmet.'],
 ['The middle linebacker is often called the...',['Mike','Joe','Max'],'Coaches call the middle linebacker the Mike.'],
 ['How many players are on defense?',['11','9','10','12'],'Defense has 11 players, just like offense.'],
 ['What does "QB" stand for?',['Quarterback','Quick ball','Quiet blocker'],'QB is short for quarterback.'],
 ['What does "WR" stand for?',['Wide receiver','Wild runner','Water runner'],'WR is short for wide receiver.'],
 ['What does "RB" stand for?',['Running back','Red ball','Right blocker'],'RB is short for running back.'],
 ['What does "TE" stand for?',['Tight end','Top end','Team expert'],'TE is short for tight end.'],
],
off:[
 ['In personnel numbers like "12," what does the first number count?',['Running backs','Tight ends','Wide receivers'],'First number = running backs. Second = tight ends.'],
 ['In personnel numbers like "12," what does the second number count?',['Tight ends','Running backs','Linemen'],'First number = running backs. Second = tight ends.'],
 ['What is 11 personnel?',['1 RB, 1 TE, 3 WR','1 RB, 1 TE, 1 WR','11 wide receivers'],'One back, one tight end, and the other three are receivers.'],
 ['What is 12 personnel?',['1 RB, 2 TE, 2 WR','1 RB, 1 TE, 3 WR','2 RB, 1 TE, 2 WR'],'One back, two tight ends, two receivers.'],
 ['What is 21 personnel?',['2 RB, 1 TE, 2 WR','1 RB, 2 TE, 2 WR','2 RB, 2 TE, 1 WR'],'Two backs, one tight end, two receivers.'],
 ['What is 22 personnel?',['2 RB, 2 TE, 1 WR','2 RB, 1 TE, 2 WR','1 RB, 2 TE, 2 WR'],'Two backs, two tight ends, one receiver.'],
 ['What is 10 personnel?',['1 RB, 0 TE, 4 WR','1 RB, 1 TE, 3 WR','0 RB, 1 TE, 4 WR'],'One back, no tight ends, four receivers.'],
 ['What is 13 personnel?',['1 RB, 3 TE, 1 WR','1 RB, 1 TE, 3 WR','3 RB, 1 TE, 1 WR'],'One back and three tight ends. Big and heavy!'],
 ['What is 20 personnel?',['2 RB, 0 TE, 3 WR','2 RB, 2 TE, 1 WR','0 RB, 2 TE, 3 WR'],'Two backs, no tight ends, three receivers.'],
 ['How many wide receivers are in 11 personnel?',['3','1','2','4'],'5 skill players minus 1 back and 1 tight end leaves 3.'],
 ['Which personnel has the most tight ends?',['13','11','21','10'],'13 personnel has 3 tight ends.'],
 ['In the I-Form, how do the two backs line up?',['In a line behind the QB','Side by side','Out wide'],'Fullback first, running back behind him, like the letter I.'],
 ['In the Singleback formation, how many backs are behind the QB?',['1','0','2','3'],'Single means one.'],
 ['In the Pistol, where does the running back line up?',['Right behind the QB','Out wide','Next to the center'],'The QB is a little back and the RB stands right behind him.'],
 ['Which formation has nobody in the backfield next to the QB?',['Empty','I-Form','Goal Line'],'Empty means everyone is out running routes.'],
 ['In the Wildcat, who takes the snap?',['The running back','The quarterback','The kicker'],'The QB lines up out wide and the RB gets the ball.'],
 ['In Trips, how many pass catchers are on one side?',['3','1','2','5'],'Trips means three together on one side.'],
 ['Which formation is built for the last few yards near the goal line?',['Goal Line','Empty','Spread'],'Goal Line uses big bodies: 2 backs and 2 tight ends.'],
 ['The Spread formation spreads the defense out with...',['4 receivers','4 tight ends','4 running backs'],'Spread uses 1 back and 4 receivers.'],
 ['Which route number is the Go route?',['9','1','5','0'],'In Huddle\'s route tree, 9 is the go.'],
 ['What is route 8 in the route tree?',['Post','Flat','Hitch','Out'],'8 is the post.'],
 ['What is route 2 in the route tree?',['Slant','Go','Corner','Curl'],'2 is the slant.'],
 ['What is route 7 in the route tree?',['Corner','Slant','Dig','Hitch'],'7 is the corner.'],
 ['What is route 5 in the route tree?',['Out','Post','Go','Slant'],'5 is the out.'],
 ['What is route 6 in the route tree?',['Dig','Flat','Go','Corner'],'6 is the dig.'],
 ['What is route 1 in the route tree?',['Flat','Post','Dig','Go'],'1 is the flat.'],
 ['What is route 0 in the route tree?',['Hitch','Post','Corner','Go'],'0 is the hitch.'],
 ['What is route 4 in the route tree?',['Curl','Corner','Flat','Go'],'4 is the curl.'],
 ['What is route 3 in the route tree?',['Comeback','Slant','Post','Dig'],'3 is the comeback.'],
 ['Which route goes straight down the field as fast as possible?',['Go','Slant','Hitch'],'The go route is straight and deep.'],
 ['Which route cuts deep toward the goal posts in the middle?',['Post','Out','Flat'],'The post is named for the goal post.'],
 ['Which route cuts deep toward the back corner of the end zone?',['Corner','Slant','Dig'],'The corner route heads for the corner.'],
 ['Which route takes a quick, short cut toward the middle?',['Slant','Go','Comeback'],'The slant is fast and short.'],
 ['Which route runs straight, then cuts flat toward the sideline?',['Out','Post','Curl'],'An out route breaks out toward the sideline.'],
 ['Which route runs up the field, then cuts across the middle?',['Dig','Corner','Flat'],'The dig crosses the middle of the field.'],
 ['Which route goes 5 yards, then stops and turns to the QB?',['Hitch','Go','Corner'],'The hitch is short and quick.'],
 ['On a dive play, where does the runner go?',['Straight ahead, fast','Wide around the end','Backward'],'Dive: straight ahead, fast and simple.'],
 ['On a zone run, what does the runner do?',['Follows his blockers and picks a hole','Runs out of bounds','Throws a pass'],'He reads the blocks and finds the open hole.'],
 ['On a power run, what do some blockers do?',['Pull across to make a wall','Run deep routes','Sit down'],'Pulling blockers lead the way.'],
 ['On a toss play, what happens?',['The QB pitches it to the back, who races to the edge','The QB kicks it','The center runs'],'A toss gets the ball outside fast.'],
 ['On a counter run, what does the runner do?',['Fakes one way, then cuts back the other way','Runs straight back','Stops and kneels'],'The fake pulls defenders the wrong way.'],
 ['What is a draw play?',['It looks like a pass, then the QB hands off late','A play drawn in the dirt','A long pass'],'Pass rushers run past the ball carrier.'],
 ['What is a QB sneak?',['The QB pushes ahead behind the center for a short gain','The QB hides on the bench','A long QB run outside'],'It is great when you need just one yard.'],
 ['What is play action?',['The QB fakes a handoff, then passes','A play with no QB','A play after a penalty'],'The fake run freezes the defense.'],
 ['What is a screen pass?',['A short pass behind a wall of blockers','A very long pass','A pass to the coach'],'Let the rushers in, then throw short with blockers ahead.'],
 ['What is an audible?',['The QB changes the play at the line','A loud crowd','A type of kick'],'The QB sees the defense and calls a new play.'],
 ['What is the snap count?',['The QB\'s signal for when the ball is snapped','How many players are on the field','The score'],'Like "Ready, set, hut!"'],
 ['What is a hard count?',['A loud fake signal to make the defense jump','A count of the fans','A long timeout'],'If a defender jumps, it\'s offside!'],
 ['What is the pocket?',['The space the linemen protect around the QB','A pocket on the uniform','The end zone'],'The QB stands in the pocket to throw.'],
 ['What is a bootleg?',['The QB fakes a handoff and rolls out the other way','A kick that bounces','A long run by a lineman'],'The defense chases the fake. The QB has room.'],
 ['What is a Hail Mary?',['A very long pass at the end of a half','A short run','A field goal'],'Throw it deep and hope someone catches it.'],
 ['What is a flea flicker?',['The RB tosses it back to the QB, who throws deep','A pass to a lineman','A kick to the side'],'The defense thinks it\'s a run, then the QB throws deep.'],
 ['What does "no-huddle" mean?',['The offense lines up fast without a huddle','There is no QB','The game is over'],'Going fast tires out the defense.'],
 ['What is a check-down?',['A short throw to a back when others are covered','A long pass','A penalty'],'Take the easy yards!'],
 ['What is an RPO?',['A run-pass option: the QB picks run or pass after the snap','A kind of kick','A defense'],'RPO stands for run-pass option.'],
 ['What is pre-snap motion?',['A player moves before the snap','The QB spikes the ball','The fans do the wave'],'Motion can show if the defense is in man or zone.'],
 ['When a QB scrambles, he...',['Runs around to escape the rush','Kicks the ball','Calls a timeout'],'Scrambling buys time or gains yards.'],
 ['Why does the offense huddle before a play?',['To hear the play call','To rest','To pick a captain'],'Everyone needs to know the play.'],
],
def:[
 ['In a 4-3 defense, how many linemen are there?',['4','3','5','2'],'4-3 means 4 linemen and 3 linebackers.'],
 ['In a 4-3 defense, how many linebackers are there?',['3','4','2','5'],'4-3 means 4 linemen and 3 linebackers.'],
 ['In a 3-4 defense, how many linebackers are there?',['4','3','2','5'],'3-4 means 3 linemen and 4 linebackers.'],
 ['How many defensive backs are in a nickel defense?',['5','4','6','3'],'Nickel = 5, like a nickel is 5 cents.'],
 ['How many defensive backs are in a dime defense?',['6','5','4','7'],'Dime = 6 defensive backs.'],
 ['What is a blitz?',['Extra players rush the QB','The defense backs up','A long pass'],'A blitz sends linebackers or DBs after the QB.'],
 ['What is man coverage?',['Each defender follows one receiver','Each defender guards an area','Nobody covers'],'Man-to-man means one defender per receiver.'],
 ['What is zone coverage?',['Each defender guards an area of the field','Each defender follows one receiver','Everybody blitzes'],'In zone, defenders guard spaces.'],
 ['In Cover 0, how many safeties are deep?',['0','1','2','3'],'Cover 0 has no deep help. Everyone is close.'],
 ['In Cover 1, how many safeties stay deep?',['1','0','2','4'],'One safety deep in the middle, man-to-man everywhere else.'],
 ['In Cover 2, how many safeties split the deep field?',['2','1','3','4'],'Each safety takes half the deep field.'],
 ['In Cover 3, how many defenders play deep?',['3','2','4','1'],'Two corners and one safety each take a deep third.'],
 ['In Cover 4, how many defenders play deep?',['4','2','3','1'],'Four defenders each take a deep quarter.'],
 ['Cover 4 is best at stopping...',['Deep passes','Short passes','Field goals'],'Four deep defenders take away the long ball.'],
 ['What beats a blitz?',['Quick, fast throws','Holding the ball a long time','Calling a timeout every play'],'Get it out before the rushers get there.'],
 ['Cover 0 usually comes with a...',['Blitz','Punt','Field goal'],'No deep safety means extra rushers.'],
 ['What do great QBs count before the snap?',['The deep safeties','The fans','The refs'],'One deep safety or two tells you the coverage.'],
 ['Two safeties deep before the snap usually means...',['Cover 2 or Cover 4','Cover 0','A blitz for sure'],'Two-high shells are Cover 2 or Cover 4.'],
 ['What is "the box"?',['The area near the line where defenders stop runs','A box of footballs','The end zone'],'More defenders in the box means they expect a run.'],
 ['Eight defenders in the box usually means the defense expects...',['A run','A long pass','A punt'],'Lots of players up close stop the run.'],
 ['What is a prevent defense?',['Many deep defenders to stop a long pass late in a game','Everybody blitzes','A goal line stand'],'Give up short yards, not the big one.'],
 ['What does a QB spy do?',['Watches the QB to stop him from running','Reads the other team\'s playbook','Kicks field goals'],'One defender shadows the quarterback.'],
 ['In Cover 3, which safety has the deep middle?',['The free safety','The strong safety','No one'],'The free safety takes the middle third.'],
 ['The strong safety usually lines up on the side with...',['The tight end','The kicker','The sideline'],'The tight end side is called the strong side.'],
 ['A defender in man coverage follows his receiver everywhere.',true,'That is what man coverage means.'],
 ['In zone coverage, a defender follows one receiver all over the field.',false,'In zone, defenders guard areas, not one player.'],
 ['What is a tackle for loss?',['Tackling a runner behind the line','A missed tackle','Tackling the coach'],'The offense loses yards. Great play!'],
 ['What is a goal line stand?',['The defense stops the offense right at the goal line','A stand that sells snacks','A long kick'],'Stop them inches from the end zone!'],
],
pen:[
 ['What is a false start?',['An offensive player moves before the snap','A defender crosses the line','A late hit'],'False start is 5 yards on the offense.'],
 ['How many yards is a false start?',['5','10','15'],'False start is a 5-yard penalty.'],
 ['What is offside?',['A defender is past the line when the ball is snapped','The QB throws too far','A kick goes out of bounds'],'Offside is 5 yards on the defense.'],
 ['How many yards is offside?',['5','10','15'],'Offside is a 5-yard penalty.'],
 ['What is holding?',['Grabbing a player to stop him','Holding the ball too long','Holding hands in the huddle'],'You can block, but you can\'t grab and hold.'],
 ['How many yards is offensive holding?',['10','5','15'],'Offensive holding is 10 yards.'],
 ['Defensive holding gives the offense 5 yards and...',['An automatic first down','A touchdown','A free kick'],'Defensive holding is 5 yards and a first down.'],
 ['What is pass interference?',['Hitting a player before the pass gets there','Catching with one hand','Throwing a short pass'],'Players must give each other a fair chance at the ball.'],
 ['Defensive pass interference: where does the offense get the ball?',['At the spot of the foul','Back 5 yards','At the 50-yard line'],'It can be a huge penalty, plus a first down.'],
 ['How many yards is offensive pass interference?',['10','5','15'],'Offensive pass interference is 10 yards.'],
 ['What is delay of game?',['The play clock runs out before the snap','A long timeout','A slow runner'],'Delay of game is 5 yards.'],
 ['How many yards is delay of game?',['5','10','15'],'Delay of game is a 5-yard penalty.'],
 ['What is a facemask penalty?',['Grabbing and pulling a helmet\'s face mask','Wearing a dirty mask','Touching your own helmet'],'Facemask is 15 yards. It\'s dangerous.'],
 ['How many yards is a facemask penalty?',['15','5','10'],'Facemask is a 15-yard penalty.'],
 ['What is roughing the passer?',['Hitting the QB too hard or late after he throws','Throwing too many passes','A QB who runs a lot'],'Roughing the passer is 15 yards and a first down.'],
 ['How many yards is roughing the passer?',['15','5','10'],'Roughing the passer is 15 yards.'],
 ['What is roughing the kicker?',['Running hard into the kicker after he kicks','Kicking the ball too far','Missing a kick'],'Roughing the kicker is 15 yards.'],
 ['Too many players on the field is how many yards?',['5','10','15'],'12 players on the field is a 5-yard penalty.'],
 ['How many yards is unsportsmanlike conduct?',['15','5','10'],'Be a good sport! It\'s 15 yards if you aren\'t.'],
 ['What is intentional grounding?',['The QB throws it away to avoid a sack with no receiver near','A ball that hits the ground on a kick','A tackle on the field'],'You can\'t throw it to nobody just to save a sack.'],
 ['What is encroachment?',['A defender touches an offensive player before the snap','A QB that runs out of bounds','A long kick'],'Encroachment is 5 yards.'],
 ['What color is the flag a ref throws for a penalty?',['Yellow','Red','Blue'],'A yellow flag means a penalty.'],
 ['In the NFL, which official wears a white hat?',['The referee','The line judge','Every official'],'The referee is the head official and wears the white hat.'],
 ['Who tells the crowd about a penalty on the microphone?',['The referee','The coach','The QB'],'The white-hat referee announces penalties.'],
 ['What does "penalty declined" mean?',['The other team said no thanks to the penalty','The ref made a mistake','The game is over'],'Sometimes the play itself was better than the penalty.'],
 ['Ref signal: both arms straight up over the head means...',['Touchdown','Timeout','Holding'],'Arms straight up = touchdown (or a good kick).'],
 ['Ref signal: palms pressed together over the head means...',['Safety','Touchdown','First down'],'Hands together up high = safety.'],
 ['Ref signal: arms waving side to side, crossing in front, means...',['Incomplete pass','Touchdown','Offside'],'That wave means no catch.'],
 ['Ref signal: pointing one arm down the field means...',['First down','Touchdown','Penalty declined'],'The ref points the way the offense is going.'],
 ['Ref signal: hands on hips means...',['Offside','Touchdown','Timeout'],'Hands on hips = offside.'],
 ['Ref signal: grabbing one wrist in front of the chest means...',['Holding','Safety','First down'],'It looks like someone being held.'],
 ['Ref signal: folded arms across the chest means...',['Delay of game','Touchdown','Facemask'],'Folded arms = waiting too long.'],
 ['Ref signal: pushing both hands forward from the shoulders means...',['Pass interference','Timeout','Safety'],'It shows a push on a receiver.'],
 ['Ref signal: hands crossed back and forth over the head means...',['Timeout','Touchdown','Holding'],'Crossing hands up high = timeout.'],
 ['Ref signal: one wrist hitting the other wrist over the head means...',['Personal foul','Touchdown','First down'],'A personal foul is a dangerous hit. 15 yards.'],
 ['Ref signal: rolling the arms over and over in front of the body means...',['False start','Safety','Touchdown'],'Rolling arms = false start.'],
 ['A penalty that would be more than half the distance to the goal line is cut to half the distance.',true,'Penalties can\'t go more than half the way to the goal line.'],
],
coach:[
 ['It\'s 3rd and 12. What do most coaches call?',['A pass','A QB sneak','A punt'],'Long yardage usually means passing.'],
 ['It\'s 4th and inches at midfield. What is a good call?',['Go for it with a QB sneak','Punt right away','Kneel down'],'Less than a yard? A sneak usually gets it.'],
 ['It\'s 4th and 15 on your own 25-yard line. What should you do?',['Punt','Go for it','Kneel down'],'Too far to go and too far from your goal. Punt it away.'],
 ['It\'s 4th and 8 at the other team\'s 15-yard line. What is a smart call?',['Kick a field goal','Punt','Kneel down'],'Take the 3 points.'],
 ['What is the red zone?',['Inside the other team\'s 20-yard line','The middle of the field','Your own end zone'],'Inside the 20 is the red zone.'],
 ['Why are long routes hard in the red zone?',['There is not much room left to run','The field gets wider','The ball is heavier'],'The end zone is only 10 yards deep.'],
 ['What is the two-minute drill?',['A fast offense at the end of a half','A 2-minute timeout','A practice game'],'Hurry, throw to the sidelines and get out of bounds.'],
 ['In the two-minute drill, why do receivers run out of bounds?',['To stop the clock','To get water','To rest'],'Out of bounds stops the clock and saves time.'],
 ['You are winning. One minute left. The other team has no timeouts. What do you do?',['Kneel down','Throw a deep pass','Punt on first down'],'Taking a knee runs out the clock.'],
 ['You are losing late and need the ball back after you score. What kick do you try?',['An onside kick','A long kickoff','A field goal'],'An onside kick is short so your team can try to grab it.'],
 ['Why does a QB spike the ball?',['To stop the clock','To celebrate','To start a new quarter'],'A spike is a quick incomplete pass. The clock stops.'],
 ['You are losing by 3 with time for one kick. What ties the game?',['A field goal','A safety','An extra point'],'3 points ties it.'],
 ['You are losing by 7. What ties the game?',['A touchdown and the extra point','A field goal','A safety'],'6 + 1 = 7.'],
 ['You are losing by 8. What ties the game?',['A touchdown and a two-point try','A touchdown and the extra point','Two safeties'],'6 + 2 = 8.'],
 ['You are losing by 2. What wins the game?',['A field goal','An extra point','A two-point try'],'3 points beats 2.'],
 ['You are losing by 6 near the end. What wins it?',['A touchdown and the extra point','A field goal','A safety'],'6 ties it and the extra point wins it.'],
 ['You are winning late. Why run the ball?',['To keep the clock running','To score faster','To stop the clock'],'Runs that stay in bounds keep the clock moving.'],
 ['You are losing late. Why throw passes to the sideline?',['So players can get out of bounds and stop the clock','So the fans can see','To get tackled in bounds'],'Save time to score again.'],
 ['Why should a coach mix runs and passes?',['To keep the defense guessing','To tire out the QB','Because it\'s a rule'],'If they don\'t know what\'s coming, it\'s harder to stop.'],
 ['It\'s 3rd and 1. What is a good call?',['A short run or QB sneak','A Hail Mary','A punt'],'One yard? Run it hard.'],
 ['The defense is blitzing a lot. What should you call?',['Quick passes and screens','Long, slow plays','Kneel downs'],'Quick throws beat the rush.'],
 ['When should a coach call a timeout?',['To stop the clock or avoid a delay of game','Whenever he is bored','After every play'],'Timeouts are precious. Save them!'],
 ['You are backed up at your own 2-yard line. What is most important?',['Don\'t get tackled in your own end zone','Throw a Hail Mary','Kneel down'],'Getting tackled there is a safety: 2 points for them.'],
 ['What is clock management?',['Using the time on the clock wisely','Fixing the scoreboard','Winding a watch'],'Great coaches know when to speed up or slow down.'],
 ['What is a fake punt?',['A surprise run or pass when they think you\'ll punt','A punt that goes backward','A punt with no ball'],'A trick play to keep the ball.'],
 ['What should a running back do with the ball?',['Hold it high and tight','Hold it out to the side','Toss it in the air'],'High and tight stops fumbles.'],
 ['Why might a coach call a timeout right before the other team kicks a field goal?',['To make the kicker wait and think','To stop the kick forever','To change the score'],'That is called "icing" the kicker.'],
 ['You score a touchdown and are now behind by 2. What should you try?',['A two-point try','The extra point kick','Nothing'],'2 points ties the game. The kick only gets 1.'],
 ['It\'s 1st and 10. What can you call?',['Anything: a run or a pass','Only a punt','Only a field goal'],'On 1st down you have lots of choices.'],
 ['The other team has 8 in the box. What might work best?',['A pass','A QB sneak','A dive up the middle'],'Lots of defenders near the line leaves fewer to cover passes.'],
 ['It\'s 4th down and you are at your own 10-yard line. What should you do?',['Punt','Go for it','Kick a field goal'],'Punt it away from your own end zone.'],
 ['What is a "turnover on downs"?',['Missing on 4th down so the other team gets the ball','Dropping a punt','A fumble out of bounds'],'Going for it and missing gives them the ball right there.'],
],
teams:[
 ['How many teams are in the NFL?',['32','30','28','36'],'There are 32 NFL teams.'],
 ['How many teams are in each division?',['4','3','5','8'],'Every division has 4 teams.'],
 ['How many divisions are in the NFL?',['8','4','6','10'],'4 in the AFC and 4 in the NFC.'],
 ['What are the two NFL conferences called?',['AFC and NFC','East and West','Big and Small'],'The American and National Football Conferences.'],
 ['How many teams are in each conference?',['16','8','12','32'],'32 teams split into two conferences of 16.'],
 ['What is the big championship game at the end of the season called?',['The Super Bowl','The Pro Bowl','The Rose Bowl'],'The AFC champ plays the NFC champ in the Super Bowl.'],
 ['In the Super Bowl, the AFC champion plays...',['The NFC champion','Another AFC team','A college team'],'One team from each conference.'],
 ['Which city do the Titans play in?',['Nashville','Chicago','Atlanta'],'The Tennessee Titans play in Nashville.'],
 ['Which city do the Carolina Panthers play in?',['Charlotte','Atlanta','Nashville'],'The Panthers play in Charlotte, North Carolina.'],
 ['The New England Patriots play near which big city?',['Boston','Chicago','Miami'],'The Patriots play near Boston, Massachusetts.'],
 ['Which city do the Minnesota Vikings play in?',['Minneapolis','Chicago','Detroit'],'The Vikings play in Minneapolis.'],
 ['The Arizona Cardinals play near which city?',['Phoenix','Denver','Seattle'],'The Cardinals play near Phoenix.'],
 ['The Washington Commanders play near which city?',['Washington, D.C.','Seattle','Boston'],'The Commanders play near Washington, D.C. Not the same Washington as Seattle!'],
 ['Which city do the Tampa Bay Buccaneers play in?',['Tampa','Miami','Orlando'],'The Bucs play in Tampa, Florida.'],
 ['Which two teams share a stadium in New Jersey?',['Giants and Jets','Eagles and Steelers','Bills and Patriots'],'The New York Giants and Jets both play in New Jersey.'],
 ['Which two teams share a stadium in Los Angeles?',['Rams and Chargers','Raiders and Chargers','Rams and Cardinals'],'The Rams and Chargers both play in Los Angeles.'],
 ['Which team\'s name is a number?',['49ers','Bills','Jets'],'The San Francisco 49ers.'],
 ['Which of these teams is named after a bird?',['Eagles','Bears','Lions','Bengals'],'Eagles, Seahawks, Falcons, Ravens and Cardinals are all birds.'],
 ['Which of these teams is named after a bird?',['Ravens','Broncos','Dolphins','Jaguars'],'A raven is a big black bird.'],
 ['Which of these teams is named after a bird?',['Falcons','Rams','Colts','Texans'],'A falcon is a fast bird.'],
 ['Which of these teams is named after a big cat?',['Jaguars','Eagles','Bills','Cowboys'],'Jaguars, Lions, Bengals and Panthers are all cats.'],
 ['Which of these teams is named after a big cat?',['Bengals','Ravens','Saints','Chiefs'],'A Bengal tiger is a big cat.'],
 ['Which of these teams is named after a big cat?',['Panthers','Falcons','Giants','Jets'],'A panther is a big cat.'],
 ['Which team is named after a sea animal?',['Dolphins','Bears','Colts'],'The Miami Dolphins.'],
 ['Which team is named after a horse?',['Broncos','Bears','Lions'],'A bronco is a wild horse. (The Colts are horses too!)'],
 ['Which team is named after pirates?',['Buccaneers','Bears','Saints'],'Buccaneers were pirates on the sea.'],
 ['Seahawks fans call themselves the...',['12s','Hawk Squad','Blue Crew'],'The fans are the 12th player on the team.'],
 ['Seattle is in which state?',['Washington','Oregon','California'],'Seattle is in Washington State.'],
 ['Which conference are the Seahawks in?',['NFC','AFC'],'The Seahawks are in the NFC West.'],
]};

let BANK=[],BYID={},BUILT_FOR=-1;
function add(cat,id,q,a,why,x){const o={id,cat,q,a,why};if(x)Object.assign(o,x);BANK.push(o)}
function tf(cat,id,s,truth,why,x){add(cat,id,s,truth?['True','False']:['False','True'],why,Object.assign({tf:1},x||{}))}

function buildTeams(){
 ALLT.forEach(t=>{
  const r=rng('t'+t),N=nick(t),C=city(t),D=DIVOF[t],T=AB[t];
  const otherCity=ALLT.filter(u=>city(u)!=C);
  add('teams',`tn-${T}`,`Finish the team name: ${C} ___`,[N,...pickN(r,otherCity,3).map(nick)],`They are the ${full(t)}.`,{m:{k:'nick',t}});
  const cities=pickN(r,[...new Set(otherCity.map(city))],3);
  add('teams',`tc-${T}`,`Finish the team name: ___ ${N}`,[C,...cities],`They are the ${full(t)}.`,{m:{k:'city',t}});
  add('teams',`cf-${T}`,`Are the ${full(t)} in the AFC or the NFC?`,[conf(t),conf(t)=='AFC'?'NFC':'AFC'],`The ${N} play in the ${D}.`,{m:{k:'conf',t}});
  const otherDivs=DIVN.filter(d=>d!=D),sameConf=otherDivs.filter(d=>d.startsWith(conf(t)));
  const dd=[pickN(r,sameConf,1)[0]];dd.push(...pickN(r,otherDivs.filter(d=>!dd.includes(d)),2));
  add('teams',`dv-${T}`,`Which division are the ${N} in?`,[D,...dd],`The ${D}: ${DIVS.find(x=>x[0]==D)[1].map(nick).join(', ')}.`,{m:{k:'div',t}});
  const rv=pickN(r,rivals(t),1)[0];
  add('teams',`rv-${T}`,`Which team is in the same division as the ${N}?`,[nick(rv),...pickN(r,ALLT.filter(u=>DIVOF[u]!=D),3).map(nick)],`The ${N} and ${nick(rv)} are both in the ${D}.`,{m:{k:'rival',t,c:rv}});
  const truth=t%2==0,shown=truth?D:pickN(r,sameConf,1)[0];
  tf('teams',`td-${T}`,`True or false: the ${N} are in the ${shown}.`,truth,truth?`Yes! The ${N} are in the ${D}.`:`The ${N} are in the ${D}, not the ${shown}.`,{m:{k:'tfdiv',t,d:shown}});
  add('teams',`lg-${T}`,'Which team\'s logo is this?',[full(t),...pickN(r,ALLT.filter(u=>u!=t),3).map(full)],`That is the ${full(t)} logo.`,{vis:{logo:t},m:{k:'logo',t}});
  const fc=farColors(r,t,3);
  add('teams',`co-${T}`,'Which team wears these colors?',[full(t),...fc.map(full)],`Those are ${N} colors.`,{vis:{sw:[TEAMS[t][2],TEAMS[t][3]]},m:{k:'colors',t}});
  const fc2=farColors(r,t,3),cr={};[t,...fc2].forEach(u=>cr[full(u)]={sw:[TEAMS[u][2],TEAMS[u][3]]});
  add('teams',`cs-${T}`,`Which colors belong to the ${N}?`,[full(t),...fc2.map(full)],`The ${N} wear these colors.`,{cr,m:{k:'colors',t}});
  if(STATE[T]){const st=STATE[T];
   add('teams',`st-${T}`,`Which state do the ${full(t)} play in?`,[st,...pickN(r,ALLSTATES.filter(s=>s!=st),3)],STATE_WHY[T]||`The ${N} play in ${st}.`,{m:{k:'state',t}})}
 });
 DIVS.forEach(([D,ts],i)=>{const r=rng('d'+i);
  const out=pickN(r,ALLT.filter(u=>DIVOF[u]!=D),1)[0];
  add('teams',`ni-${i}`,`Which team is NOT in the ${D}?`,[nick(out),...ts.slice(0,3).map(nick)],`The ${D} is the ${ts.map(nick).join(', ')}. The ${nick(out)} are in the ${DIVOF[out]}.`,{m:{k:'notin',d:D,c:out}});
  add('teams',`wd-${i}`,`Which division has the ${ts.map(nick).join(', ')}?`,[D,...pickN(r,DIVN.filter(d=>d!=D),3)],`They are the 4 teams of the ${D}.`,{m:{k:'whichdiv',d:D}});
 });
 /* same state: one right answer, so the other teams from that state are kept out of the choices */
 const byState={};AB.forEach((a,t)=>{if(STATE[a])(byState[STATE[a]]=byState[STATE[a]]||[]).push(t)});
 Object.entries(byState).forEach(([st,ts])=>{if(ts.length<2)return;
  ts.forEach(t=>ts.forEach(u=>{if(u==t)return;const r=rng('ss'+t+'-'+u);
   const others=ALLT.filter(v=>STATE[AB[v]]&&STATE[AB[v]]!=st&&v!=SF&&v!=WAS);
   add('teams',`ss-${AB[t]}-${AB[u]}`,`Which team plays in the same state as the ${full(t)}?`,[full(u),...pickN(r,others,3).map(full)],`The ${nick(t)} and ${nick(u)} both play in ${st}.`,{m:{k:'samestate',t,c:u}});
  }))});
}

function buildMine(){
 BANK=BANK.filter(q=>q.cat!='my');
 const t=(HUD.state()&&HUD.state().team)|0,r=rng('my'+t),N=nick(t),C=city(t),D=DIVOF[t],T=AB[t],rv=rivals(t);
 BUILT_FOR=t;
 add('my','my-city',`Finish your team's name: ___ ${N}`,[C,...pickN(r,[...new Set(ALLT.filter(u=>city(u)!=C).map(city))],3)],`Your team is the ${full(t)}!`,{m:{k:'city',t}});
 add('my','my-nick',`Finish your team's name: ${C} ___`,[N,...pickN(r,ALLT.filter(u=>city(u)!=C),3).map(nick)],`Your team is the ${full(t)}!`,{m:{k:'nick',t}});
 add('my','my-conf',`Is your team, the ${N}, in the AFC or the NFC?`,[conf(t),conf(t)=='AFC'?'NFC':'AFC'],`The ${N} are in the ${D}.`,{m:{k:'conf',t}});
 add('my','my-div',`Which division are your ${N} in?`,[D,...pickN(r,DIVN.filter(d=>d!=D),3)],`The ${D}: ${[t,...rv].map(nick).join(', ')}.`,{m:{k:'div',t}});
 rv.forEach((u,i)=>add('my',`my-rv${i}`,`Which team is a division rival of your ${N}?`,[nick(u),...pickN(rng('myr'+t+i),ALLT.filter(v=>DIVOF[v]!=D),3).map(nick)],`The ${nick(u)} are in the ${D} with the ${N}. You play them twice a year!`,{m:{k:'rival',t,c:u}}));
 const out=pickN(r,ALLT.filter(u=>DIVOF[u]!=D),1)[0];
 add('my','my-notin',`Which team is NOT in your team's division?`,[nick(out),...rv.map(nick)],`The ${nick(out)} are in the ${DIVOF[out]}. Your division is the ${D}.`,{m:{k:'notin',d:D,c:out}});
 const fc=farColors(r,t,3),cr={};[t,...fc].forEach(u=>cr[full(u)]={sw:[TEAMS[u][2],TEAMS[u][3]]});
 add('my','my-colors',`Which colors are your ${N} colors?`,[full(t),...fc.map(full)],`Those are the ${N} colors!`,{cr,m:{k:'colors',t}});
 const lo=pickN(r,ALLT.filter(u=>u!=t),3),lr={};[t,...lo].forEach(u=>lr[full(u)]={logo:u});
 add('my','my-logo',`Tap your team's logo: the ${N}!`,[full(t),...lo.map(full)],`That's the ${N} logo!`,{cr:lr,m:{k:'logo',t}});
 if(STATE[T])add('my','my-state',`Which state do your ${N} play in?`,[STATE[T],...pickN(r,ALLSTATES.filter(s=>s!=STATE[T]),3)],STATE_WHY[T]||`The ${N} play in ${STATE[T]}.`,{m:{k:'state',t}});
 tf('my','my-tf',`True or false: your ${N} play in the AFC.`,conf(t)=='AFC',`The ${N} are in the ${D}.`,{m:{k:'tfconf',t}});
 add('my','my-count',`Counting your ${N}, how many teams are in your division?`,['4','3','5','6'],`The ${D} has 4 teams: ${[t,...rv].map(nick).join(', ')}.`);
 BYID={};BANK.forEach(q=>BYID[q.id]=q);
}

function buildBank(){
 BANK=[];
 Object.entries(H).forEach(([cat,list])=>list.forEach((x,i)=>{const id=`${cat}-${i}`;
  if(typeof x[1]=='boolean')tf(cat,id,x[0],x[1],x[2]);else add(cat,id,x[0],x[1],x[2])}));
 buildTeams();buildMine();
}
buildBank();
function ensureMine(){const t=(HUD.state()&&HUD.state().team)|0;if(t!=BUILT_FOR)buildMine()}
const pool=cat=>BANK.filter(q=>q.cat==cat);

/* ---------- saved state ---------- */
const st=()=>{const s=HUD.store('trivia');s.decks=s.decks||{};s.retry=s.retry||[];s.seen=s.seen||{};s.best=s.best||{};s.rounds=s.rounds|0;return s};
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const seenCount=()=>{const s=st();return BANK.filter(q=>s.seen[q.id]).length};

/* the deck: a shuffled pile per category; a question comes back only after the whole pile is used */
function draw(cat,skip){
 const s=st(),ids=new Set(pool(cat).map(q=>q.id));
 let d=(s.decks[cat]||[]).filter(id=>ids.has(id));
 for(let tries=0;tries<2;tries++){
  const off=!navigator.onLine;
  while(d.length){const id=d.shift();const q=BYID[id];if(!q||skip.has(id))continue;if(off&&(q.vis&&q.vis.logo!=null||q.cr&&Object.values(q.cr)[0].logo!=null))continue;s.decks[cat]=d;return q}
  d=shuf([...ids].filter(id=>!skip.has(id)));
 }
 s.decks[cat]=d;return null;
}

/* ---------- sounds (synthesized) ---------- */
function tone(f,t,dur,type,vol,f2){const ac=HUD.audio&&HUD.audio();if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.05)}
function sfx(kind){if(st().mute)return;try{const ac=HUD.audio&&HUD.audio();if(!ac)return;const t=ac.currentTime;
 if(kind=='ok'){tone(660,t,.12,'triangle',.18);tone(990,t+.1,.22,'triangle',.18)}
 else if(kind=='no'){tone(220,t,.35,'sawtooth',.08,110)}
 else if(kind=='tick'){tone(1200,t,.05,'square',.04)}
 else if(kind=='fire'){[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.07,.12,'triangle',.12))}
 else if(kind=='end'){[392,523,659,784].forEach((f,i)=>tone(f,t+i*.13,i==3?.5:.14,'triangle',.14))}
}catch(e){}}
function say(text){const S=HUD.state();if(!S||!S.tts||!text)return;try{if(HUD.announcer)HUD.announcer(text);else if(HUD.speakRaw)HUD.speakRaw(text)}catch(e){}}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
#v-trivia{--tvc:var(--acc)}
.tv-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;margin:6px 0 22px}
.tv-mode{position:relative;height:auto;min-height:132px;padding:16px 18px;text-align:left;display:grid;align-content:start;gap:6px;border:0;border-radius:var(--r);background:linear-gradient(140deg,var(--m1),var(--m2));color:#fff;box-shadow:0 6px 20px #0005}
.tv-mode b{font:800 30px/1 var(--cond);letter-spacing:.3px;text-transform:uppercase}
.tv-mode span{font-size:15px;font-weight:600;opacity:.92}
.tv-mode small{margin-top:auto;font-size:13px;font-weight:700;background:#0003;border-radius:999px;padding:4px 10px;justify-self:start}
.tv-mode .tv-chk{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;background:#fff;color:#1a9b4a;display:grid;place-items:center;font-weight:900;font-size:20px}
.tv-h2{font:800 24px var(--cond);text-transform:uppercase;letter-spacing:.4px;margin:4px 0 10px}
.tv-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.tv-cat{height:auto;min-height:64px;padding:10px 14px;text-align:left;display:grid;gap:3px;background:var(--card);border-radius:16px;border-left:6px solid var(--cc)}
.tv-cat b{font-size:17px}.tv-cat small{color:var(--mut);font-size:13px}
.tv-foot{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:20px;color:var(--mut)}
.tv-meter{height:10px;border-radius:99px;background:var(--card2);overflow:hidden;margin:4px 0 18px}
.tv-meter i{display:block;height:100%;background:var(--acc);border-radius:99px}
.tv-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.tv-top .tv-x{width:52px;padding:0;font-size:22px}
.tv-pill{background:var(--card2);border-radius:999px;padding:8px 14px;font-weight:800;font-size:17px;white-space:nowrap}
.tv-pill.tv-time{font:800 24px var(--cond);min-width:84px;text-align:center}
.tv-pill.tv-low{background:var(--bad);color:#fff}
.tv-sp{flex:1}
.tv-fire{display:inline-flex;align-items:center;gap:2px;font:800 24px var(--cond);color:var(--warn)}
.tv-fire svg{width:28px;height:28px}
.tv-fire[hidden]{display:none}
.tv-fire.tv-hot svg{animation:tvflick .5s infinite alternate}
@keyframes tvflick{to{transform:scale(1.15) rotate(4deg)}}
.tv-prog{height:8px;border-radius:99px;background:var(--card2);overflow:hidden;margin-bottom:14px}
.tv-prog i{display:block;height:100%;background:var(--tvc);transition:width .3s}
.tv-card{background:var(--card);border-radius:var(--r);padding:22px;border:3px solid transparent;transition:border-color .15s,background .15s}
.tv-card.tv-ok{border-color:var(--good);background:color-mix(in srgb,var(--good) 14%,var(--card))}
.tv-card.tv-no{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,var(--card))}
.tv-tag{display:inline-block;font-weight:800;font-size:13px;letter-spacing:.5px;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:var(--tvc);color:#111}
.tv-tag.tv-again{background:var(--warn);color:#111;margin-left:6px}
.tv-q{font-size:28px;line-height:1.25;font-weight:800;margin:14px 0 6px}
.tv-vis{display:flex;justify-content:center;gap:14px;margin:14px 0 4px;flex-wrap:wrap}
.tv-vis img{width:170px;height:170px;object-fit:contain;filter:drop-shadow(0 4px 12px #0007)}
.tv-sw{display:flex;border-radius:16px;overflow:hidden;border:3px solid #fff3;box-shadow:0 4px 12px #0006}
.tv-sw i{width:86px;height:86px;display:block}
.tv-ans{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}
.tv-ans button{min-height:84px;height:auto;padding:12px 16px;font-size:22px;font-weight:800;border-radius:18px;background:var(--card2);border:3px solid var(--line);line-height:1.2;display:flex;align-items:center;justify-content:center;gap:10px;text-align:center}
.tv-ans button.tv-vis2{min-height:118px}
.tv-ans button .tv-sw i{width:62px;height:62px}
.tv-ans button img{width:92px;height:92px;object-fit:contain}
.tv-ans button.tv-right{background:var(--good);border-color:var(--good);color:#06240f}
.tv-ans button.tv-wrong{background:var(--bad);border-color:var(--bad);color:#fff}
.tv-ans button.tv-dim{opacity:.45}
.tv-ans button:disabled{opacity:1}
.tv-ans button.tv-dim:disabled{opacity:.45}
.tv-why{margin-top:16px;font-size:20px;line-height:1.35;font-weight:600;padding:14px 16px;border-radius:14px;background:var(--card2)}
.tv-why b{display:block;font:800 26px var(--cond);text-transform:uppercase;margin-bottom:2px}
.tv-why.tv-ok b{color:var(--good)}.tv-why.tv-no b{color:var(--bad)}
.tv-next{display:block;width:100%;min-height:68px;margin-top:14px;font:800 26px var(--cond);text-transform:uppercase;letter-spacing:.5px;background:var(--acc);color:var(--acct);border:0;border-radius:18px}
.tv-flash{position:fixed;inset:0;pointer-events:none;z-index:50;opacity:0;transition:opacity .35s}
.tv-flash.tv-on{opacity:.28;transition:none}
.tv-sum{text-align:center;background:var(--card);border-radius:var(--r);padding:28px 20px}
.tv-sum h2{font:800 40px var(--cond);text-transform:uppercase;margin:0}
.tv-stars{display:flex;justify-content:center;gap:10px;margin:16px 0}
.tv-stars svg{width:72px;height:72px}
.tv-big{font:800 64px/1 var(--cond);margin:6px 0}
.tv-sum p{font-size:19px;color:var(--mut);margin:6px 0}
.tv-sum .tv-row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px}
.tv-sum .tv-row button{min-height:60px;font-size:19px;padding:0 24px;border-radius:16px}
.tv-sum .tv-row .tv-go{background:var(--acc);color:var(--acct);border:0}
.tv-miss{text-align:left;margin:18px auto 0;max-width:640px;display:grid;gap:8px}
.tv-miss div{background:var(--card2);border-radius:12px;padding:10px 14px;font-size:16px}
.tv-miss div b{color:var(--good)}
.tv-school{display:flex;align-items:center;gap:16px;width:100%;height:auto;min-height:96px;margin:4px 0 18px;padding:16px 20px;border:0;border-radius:var(--r);text-align:left;color:#fff;background:linear-gradient(120deg,#4f8cff,#b07cff 55%,#ff7a3d);box-shadow:0 6px 22px #0006}
.tv-school .tv-qm{flex:none;width:62px;height:62px;border-radius:50%;background:#fff3;display:grid;place-items:center;font:800 40px var(--cond)}
.tv-school b{display:block;font:800 30px/1 var(--cond);text-transform:uppercase}
.tv-school span{font-size:16px;font-weight:600;opacity:.95}
.tv-school .tv-arr{margin-left:auto;font:800 34px var(--cond)}
@media(max-width:560px){.tv-ans{grid-template-columns:1fr}.tv-q{font-size:23px}.tv-ans button{min-height:64px;font-size:19px}.tv-vis img{width:130px;height:130px}.tv-sw i{width:64px;height:64px}.tv-mode b{font-size:26px}.tv-big{font-size:52px}}
@media(prefers-reduced-motion:reduce){.tv-fire.tv-hot svg{animation:none}}
`;document.head.appendChild(css);

const FLAME='<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.4-4 2.5-5.2.3 1.6 1 2.6 2 3.2C11 8 11 5 12 2z" fill="#ff8a1f"/><path d="M12 12c.6 1.6 2.4 2.3 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.3.8-2 1.4-2.6.1.8.5 1.2 1 1.4-.3-1-.3-2 0-3.1z" fill="#ffd84d"/></svg>';
const STAR=on=>`<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="${on?'#ffcf4d':'none'}" stroke="${on?'#ffcf4d':'#5b6676'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const ICON='<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.4"/><circle cx="12" cy="17.2" r=".6"/>';

const MODES=[
 {k:'quick',t:'Quick 10',d:'10 questions from everything',m1:'#2f6fe0',m2:'#4f8cff'},
 {k:'team',t:'Team Trivia',d:'Cities, colors, logos and divisions',m1:'#1f8f84',m2:'#2ec4b6'},
 {k:'light',t:'Lightning',d:'60 seconds. Go fast!',m1:'#d48a00',m2:'#ffb020'},
 {k:'streak',t:'Streak',d:'Keep going until you miss',m1:'#c8402f',m2:'#ff7a3d'},
 {k:'daily',t:'Daily 5',d:'The same 5 for today',m1:'#7a4bd6',m2:'#b07cff'}];

/* ---------- the screen ---------- */
const root=HUD.addView({id:'trivia',label:'Trivia',icon:ICON,before:'games',html:'',onShow:()=>{if(!run)home()}});
const flash=document.createElement('div');flash.className='tv-flash';document.body.appendChild(flash);
let run=null;

function bestTxt(k){const b=st().best[k];return b==null?'No best yet':(k=='quick'?`Best: ${b} of 10`:k=='daily'?`Best: ${b} of 5`:`Best: ${b}`)}
function home(){
 stopTimer();run=null;ensureMine();
 const s=st(),seen=seenCount(),tot=BANK.length,dly=s.daily&&s.daily.date==today()&&s.daily.done;
 root.innerHTML=`<div class="vh"><h1>Trivia</h1><span class="mut" id="tvSeen">${seen} of ${tot} questions seen</span></div>
 <div class="tv-meter"><i style="width:${(seen/tot*100).toFixed(1)}%"></i></div>
 <div class="tv-modes">${MODES.map(m=>`<button class="tv-mode" data-mode="${m.k}" style="--m1:${m.m1};--m2:${m.m2}">${m.k=='daily'&&dly?'<span class="tv-chk" aria-label="Done today">✓</span>':''}<b>${m.t}</b><span>${m.d}</span><small>${m.k=='daily'?(dly?`Done today: ${s.daily.score} of 5`:'Ready for today!'):bestTxt(m.k)}</small></button>`).join('')}</div>
 <h2 class="tv-h2">Pick a Category</h2>
 <div class="tv-cats">${CATS.map(([k,l,c])=>{const p=pool(k);const sn=p.filter(q=>s.seen[q.id]).length;return`<button class="tv-cat" data-cat="${k}" style="--cc:${c}"><b>${k=='my'?esc('My Team: '+nick(HUD.state().team|0)):esc(l)}</b><small>${sn} of ${p.length} seen${s.best['cat:'+k]!=null?` · Best ${s.best['cat:'+k]} of 10`:''}</small></button>`}).join('')}</div>
 <div class="tv-foot"><button id="tvMute" aria-pressed="${!s.mute}">Sounds: ${s.mute?'off':'on'}</button></div>`;
 root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));
 root.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>start('cat',b.dataset.cat));
 root.querySelector('#tvMute').onclick=()=>{const s=st();s.mute=!s.mute;HUD.save();home()};
}

/* slots for a mixed round of 10: defense is one slot in ten */
const MIX=['teams','teams','teams','rules','pos','off','def','pen','coach','my'];
function start(mode,cat){
 try{HUD.audio()}catch(e){}
 ensureMine();const s=st();s.rounds++;
 run={mode,cat,i:0,score:0,streak:0,top:0,asked:new Set(),miss:[],retried:0,plan:[],q:null,lock:false};
 if(mode=='daily'){
  if(!(s.daily&&s.daily.date==today()&&s.daily.ids&&s.daily.ids.every(id=>BYID[id]))){
   const r=rng('day'+today()),fixed=BANK.filter(q=>q.cat!='my'),cats=shuf(['teams','teams','rules','pos','off','pen','coach','def'],r).slice(0,5);
   const ids=[];cats.forEach(c=>{const p=fixed.filter(q=>q.cat==c&&!ids.includes(q.id));ids.push(p[r()*p.length|0].id)});
   s.daily={date:today(),ids,done:false,score:0}}
  run.list=s.daily.ids.slice();
 }
 if(mode=='light'){run.end=Date.now()+60000;run.timer=setInterval(tickTime,200)}
 HUD.save();next();
}
function catFor(){
 if(run.mode=='cat')return run.cat;
 if(run.mode=='team')return 'teams';
 if(!run.plan.length)run.plan=shuf(MIX);
 return run.plan.shift();
}
function pickQ(){
 const s=st();
 if(run.mode=='daily')return{q:BYID[run.list[run.i]],again:false};
 /* a missed question from an earlier round comes back, at most one in three */
 if(run.i>0&&run.i%3==1){
  const due=s.retry.find(x=>x.due<=s.rounds&&BYID[x.id]&&!run.asked.has(x.id)&&(run.mode!='cat'||BYID[x.id].cat==run.cat)&&(run.mode!='team'||BYID[x.id].cat=='teams'));
  if(due)return{q:BYID[due.id],again:true};
 }
 let c=catFor(),q=draw(c,run.asked);
 if(!q)for(const k of shuf(MIX)){q=draw(k,run.asked);if(q)break}
 return{q,again:false};
}
const total=()=>run.mode=='quick'||run.mode=='cat'||run.mode=='team'?10:run.mode=='daily'?5:0;

function next(){
 if(!run)return;
 if(run.mode=='light'&&Date.now()>=run.end)return finish();
 if(total()&&run.i>=total())return finish();
 const{q,again}=pickQ();if(!q)return finish();
 run.q=q;run.again=again;run.asked.add(q.id);run.lock=false;
 run.choices=shuf(q.a);
 const vis=q.vis?(q.vis.logo!=null?`<img src="${logoUrl(q.vis.logo,300)}" alt="A team logo" onerror="this.replaceWith(Object.assign(document.createElement('p'),{textContent:'The logo did not load. Take a guess!'}))">`:`<div class="tv-sw" aria-label="Team colors"><i style="background:${q.vis.sw[0]}"></i><i style="background:${q.vis.sw[1]}"></i></div>`):'';
 const btn=(c,i)=>{const r=q.cr&&q.cr[c];let inner=esc(c),cls='';
  if(r&&r.sw){inner=`<span class="tv-sw"><i style="background:${r.sw[0]}"></i><i style="background:${r.sw[1]}"></i></span>`;cls='tv-vis2'}
  if(r&&r.logo!=null){inner=`<img src="${logoUrl(r.logo,200)}" alt="Logo ${i+1}">`;cls='tv-vis2'}
  return`<button class="${cls}" data-i="${i}" aria-label="${r?'Choice '+(i+1):esc(c)}">${inner}</button>`};
 const prog=run.mode=='light'?'':run.mode=='streak'?'':`<span class="tv-pill">${run.i+1} of ${total()}</span>`;
 const ml=run.mode=='cat'?CATL[run.cat]:MODES.find(m=>m.k==run.mode).t;
 root.style.setProperty('--tvc',CATC[q.cat]);
 root.innerHTML=`<div class="tv-top"><button class="tv-x" id="tvQuit" aria-label="Quit">✕</button><span class="tv-pill">${esc(ml)}</span>${prog}
  ${run.mode=='light'?`<span class="tv-pill tv-time" id="tvTime">60</span>`:''}<span class="tv-sp"></span>
  <span class="tv-fire${run.streak>=3?' tv-hot':''}" id="tvFire" ${run.streak>=2?'':'hidden'}>${FLAME}${run.streak}</span>
  <span class="tv-pill" id="tvScore">${run.score} right</span></div>
 ${total()?`<div class="tv-prog"><i style="width:${run.i/total()*100}%"></i></div>`:''}
 <div class="tv-card" id="tvCard"><span class="tv-tag">${esc(CATL[q.cat]=='My Team'?'My Team':CATL[q.cat])}</span>${again?'<span class="tv-tag tv-again">Try again!</span>':''}
  <div class="tv-q">${esc(q.q)}</div>${vis?`<div class="tv-vis">${vis}</div>`:''}
  <div class="tv-ans">${run.choices.map(btn).join('')}</div>
  <div id="tvAfter"></div></div>`;
 root.querySelector('#tvQuit').onclick=()=>{HUD.save();home()};
 root.querySelectorAll('.tv-ans button').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
 if(run.mode=='light')tickTime();
 const spoken=q.cr?q.q:`${q.q} ${run.choices.join('. ')}.`;say(spoken);
 scrollTo(0,0);
}
function tickTime(){if(!run||run.mode!='light')return;const left=Math.max(0,Math.ceil((run.end-Date.now())/1000)),el=root.querySelector('#tvTime');
 if(el){if(el.textContent!=String(left)&&left<=5&&left>0)sfx('tick');el.textContent=left;el.classList.toggle('tv-low',left<=10)}
 if(left<=0&&!run.lock)finish()}
function stopTimer(){if(run&&run.timer){clearInterval(run.timer);run.timer=null}clearTimeout(run&&run.auto)}

function answer(i){
 if(!run||run.lock)return;run.lock=true;
 const q=run.q,pick=run.choices[i],ok=pick==q.a[0],s=st();
 s.seen[q.id]=1;
 if(ok){run.score++;run.streak++;run.top=Math.max(run.top,run.streak);s.retry=s.retry.filter(x=>x.id!=q.id)}
 else{run.streak=0;run.miss.push(q);const r=s.retry.find(x=>x.id==q.id);if(r)r.due=s.rounds+2;else s.retry.push({id:q.id,due:s.rounds+2});if(s.retry.length>60)s.retry.shift()}
 run.i++;HUD.save();
 root.querySelectorAll('.tv-ans button').forEach((b,j)=>{b.disabled=true;const c=run.choices[j];if(c==q.a[0])b.classList.add('tv-right');else if(j==i)b.classList.add('tv-wrong');else b.classList.add('tv-dim')});
 const card=root.querySelector('#tvCard');card.classList.add(ok?'tv-ok':'tv-no');
 flash.style.background=ok?'var(--good)':'var(--bad)';flash.classList.add('tv-on');requestAnimationFrame(()=>requestAnimationFrame(()=>flash.classList.remove('tv-on')));
 sfx(ok?(run.streak>0&&run.streak%5==0?'fire':'ok'):'no');
 const sc=root.querySelector('#tvScore');if(sc)sc.textContent=`${run.score} right`;
 const fi=root.querySelector('#tvFire');if(fi){fi.hidden=run.streak<2;fi.classList.toggle('tv-hot',run.streak>=3);fi.innerHTML=FLAME+run.streak}
 const pr=root.querySelector('.tv-prog i');if(pr)pr.style.width=`${run.i/total()*100}%`;
 const ansName=q.cr?'':` The answer is ${esc(q.a[0])}.`;
 const after=root.querySelector('#tvAfter');
 if(run.mode=='light'){after.innerHTML=`<div class="tv-why ${ok?'tv-ok':'tv-no'}"><b>${ok?'Yes!':'Nope!'}</b>${ok?'':ansName}</div>`;run.auto=setTimeout(next,ok?550:1200);return}
 const end=run.mode=='streak'&&!ok||total()&&run.i>=total();
 after.innerHTML=`<div class="tv-why ${ok?'tv-ok':'tv-no'}"><b>${ok?['Nice!','Yes!','You got it!','Touchdown!'][Math.random()*4|0]:'Not quite!'}</b>${ok?'':ansName+' '}${esc(q.why)}</div><button class="tv-next" id="tvNext">${end?'See My Score':'Next'}</button>`;
 const nb=root.querySelector('#tvNext');nb.onclick=()=>{if(end)finish();else next()};
 if(!ok)say(`The answer is ${q.cr?'shown':q.a[0]}. ${q.why}`);
 nb.scrollIntoView({block:'nearest',behavior:'smooth'});
}

function finish(){
 if(!run||run.done)return;run.done=true;stopTimer();
 const s=st(),m=run.mode,n=run.i,sc=run.score;
 let stars,key=m=='cat'?'cat:'+run.cat:m,val=m=='streak'?run.top:sc,perfect=false,line;
 if(m=='light'){stars=sc>=12?3:sc>=7?2:sc>=3?1:0;perfect=sc>=5&&!run.miss.length;line=`${sc} right in 60 seconds`}
 else if(m=='streak'){stars=val>=10?3:val>=5?2:val>=2?1:0;line=`${val} in a row`}
 else{const tot=total(),p=sc/tot;stars=p>=.9?3:p>=.7?2:p>=.4?1:0;perfect=n>=tot&&sc==tot;line=`${sc} of ${tot} right`}
 const prev=s.best[key],newBest=val>0&&(prev==null||val>prev);if(prev==null||val>prev)s.best[key]=val;
 if(m=='daily'){s.daily.done=true;s.daily.score=Math.max(s.daily.score|0,sc)}
 const xp=Math.min(50,sc*5);HUD.save();
 if(xp>0)try{HUD.addXP(xp,m=='daily'?'Daily 5 trivia':'Trivia')}catch(e){}
 sfx('end');
 if(perfect){try{const t=HUD.state().team|0;HUD.confetti(TEAMS[t][2],TEAMS[t][3])}catch(e){}}
 const title=perfect?'Perfect!':stars==3?'Super Star!':stars==2?'Great Job!':stars==1?'Good Try!':'Keep Practicing!';
 const seen=seenCount();
 root.innerHTML=`<div class="tv-sum"><h2>${title}</h2><div class="tv-stars">${[0,1,2].map(i=>STAR(i<stars)).join('')}</div>
  <div class="tv-big">${m=='streak'?val:sc}</div><p>${line}${newBest?' · New best!':''}</p>
  ${xp>0?`<p><b style="color:var(--acc)">+${xp} XP</b></p>`:''}<p>${seen} of ${BANK.length} questions seen</p>
  ${run.miss.length?`<div class="tv-miss">${run.miss.slice(0,6).map(q=>`<div>${esc(q.q)}<br>${q.cr?'':`<b>${esc(q.a[0])}</b> · `}${esc(q.why)}</div>`).join('')}</div><p>Missed ones come back in a few rounds.</p>`:''}
  <div class="tv-row"><button class="tv-go" id="tvAgain">${m=='daily'?'Play Quick 10':'Play Again'}</button><button id="tvHome">All Trivia</button></div></div>`;
 root.querySelector('#tvAgain').onclick=()=>m=='daily'?start('quick'):start(m,run.cat);
 root.querySelector('#tvHome').onclick=home;
 say(`${title} ${line}.`);
}

HUD.on('view',v=>{if(v!='trivia'&&run){stopTimer();run=null}});

/* the card on Coach School */
function schoolCard(){
 const sec=document.getElementById('v-school');if(!sec||sec.querySelector('.tv-school'))return;
 const b=document.createElement('button');b.className='tv-school';
 b.innerHTML=`<span class="tv-qm">?</span><span><b>Play Trivia</b><span>${BANK.length} questions: teams, rules, plays and more!</span></span><span class="tv-arr">›</span>`;
 b.onclick=()=>HUD.show('trivia');
 const vh=sec.querySelector('.vh');vh?vh.after(b):sec.prepend(b);
}
schoolCard();

window.__trivia={get bank(){return BANK},DIVS,AB,STATE,MIX,buildMine,draw,start,answer,finish,get run(){return run},st};
})();
